#!/usr/bin/env node

/**
 * Flowise Custom Node Development Validator
 * Checks for common caching and build issues
 */

const fs = require('fs')
const path = require('path')

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m'
}

function colorize(text, color) {
    return `${colors[color]}${text}${colors.reset}`
}

function print(level, message) {
    const timestamp = new Date().toISOString().slice(11, 19)
    let prefix, color

    switch (level) {
        case 'info':
            prefix = '[INFO]'
            color = 'blue'
            break
        case 'success':
            prefix = '[SUCCESS]'
            color = 'green'
            break
        case 'warning':
            prefix = '[WARNING]'
            color = 'yellow'
            break
        case 'error':
            prefix = '[ERROR]'
            color = 'red'
            break
        default:
            prefix = '[LOG]'
            color = 'white'
    }

    console.log(`${colorize(timestamp, 'cyan')} ${colorize(prefix, color)} ${message}`)
}

class FlowiseDevValidator {
    constructor() {
        this.rootDir = process.cwd()
        this.issues = []
        this.recommendations = []
    }

    // Check if we're in the correct directory
    checkProjectStructure() {
        print('info', 'Checking project structure...')

        const requiredDirs = ['packages/components', 'packages/server', 'packages/ui']

        const requiredFiles = ['package.json', 'pnpm-workspace.yaml', 'turbo.json']

        for (const dir of requiredDirs) {
            if (!fs.existsSync(path.join(this.rootDir, dir))) {
                this.issues.push(`Missing required directory: ${dir}`)
            }
        }

        for (const file of requiredFiles) {
            if (!fs.existsSync(path.join(this.rootDir, file))) {
                this.issues.push(`Missing required file: ${file}`)
            }
        }

        if (this.issues.length === 0) {
            print('success', 'Project structure looks good')
        }
    }

    // Check for ghost nodes (built but no source)
    checkGhostNodes() {
        print('info', 'Checking for ghost nodes...')

        const distToolsDir = path.join(this.rootDir, 'packages/components/dist/nodes/tools')
        const sourceToolsDir = path.join(this.rootDir, 'packages/components/nodes/tools')

        if (!fs.existsSync(distToolsDir)) {
            print('warning', 'No dist folder found - build might be needed')
            return
        }

        if (!fs.existsSync(sourceToolsDir)) {
            this.issues.push('Source tools directory missing')
            return
        }

        const builtTools = fs
            .readdirSync(distToolsDir, { withFileTypes: true })
            .filter((dirent) => dirent.isDirectory())
            .map((dirent) => dirent.name)

        const sourceTools = fs
            .readdirSync(sourceToolsDir, { withFileTypes: true })
            .filter((dirent) => dirent.isDirectory())
            .map((dirent) => dirent.name)

        const ghostNodes = builtTools.filter((tool) => !sourceTools.includes(tool))

        if (ghostNodes.length > 0) {
            print('warning', `Found ${ghostNodes.length} ghost nodes:`)
            ghostNodes.forEach((node) => {
                print('warning', `  - ${node} (built but no source)`)
            })
            this.recommendations.push('Run "./dev-workflow.sh ghosts" to clean ghost nodes')
        } else {
            print('success', 'No ghost nodes found')
        }
    }

    // Check workspace links
    checkWorkspaceLinks() {
        print('info', 'Checking workspace links...')

        const serverComponentsLink = path.join(this.rootDir, 'packages/server/node_modules/flowise-components')

        if (!fs.existsSync(serverComponentsLink)) {
            this.issues.push('Server workspace link missing')
            this.recommendations.push('Run "pnpm install" to recreate workspace links')
        } else {
            try {
                const linkStat = fs.lstatSync(serverComponentsLink)
                if (linkStat.isSymbolicLink()) {
                    const linkTarget = fs.readlinkSync(serverComponentsLink)
                    print('success', `Workspace link exists: ${linkTarget}`)
                } else {
                    print('success', 'Workspace link exists (direct)')
                }
            } catch (err) {
                this.issues.push(`Error checking workspace link: ${err.message}`)
            }
        }
    }

    // Check for cache issues
    checkCacheStatus() {
        print('info', 'Checking cache status...')

        const cacheLocations = [
            { path: '.turbo', name: 'Turbo cache' },
            { path: 'packages/components/.turbo', name: 'Components turbo cache' },
            { path: 'packages/server/.turbo', name: 'Server turbo cache' },
            { path: 'packages/components/dist', name: 'Components dist' }
        ]

        let cacheCount = 0

        for (const cache of cacheLocations) {
            const fullPath = path.join(this.rootDir, cache.path)
            if (fs.existsSync(fullPath)) {
                cacheCount++
                const stats = fs.statSync(fullPath)
                const sizeMB = this.getDirectorySize(fullPath) / (1024 * 1024)
                print('info', `  ${cache.name}: ${sizeMB.toFixed(1)}MB`)
            }
        }

        if (cacheCount === 0) {
            print('warning', 'No caches found - first build might be slow')
        }
    }

    // Check for build consistency
    checkBuildConsistency() {
        print('info', 'Checking build consistency...')

        const sourceToolsDir = path.join(this.rootDir, 'packages/components/nodes/tools')
        const distToolsDir = path.join(this.rootDir, 'packages/components/dist/nodes/tools')

        if (!fs.existsSync(sourceToolsDir) || !fs.existsSync(distToolsDir)) {
            print('warning', 'Cannot check build consistency - missing directories')
            return
        }

        const sourceTools = fs
            .readdirSync(sourceToolsDir, { withFileTypes: true })
            .filter((dirent) => dirent.isDirectory())
            .map((dirent) => dirent.name)

        const builtTools = fs
            .readdirSync(distToolsDir, { withFileTypes: true })
            .filter((dirent) => dirent.isDirectory())
            .map((dirent) => dirent.name)

        const missingBuilds = sourceTools.filter((tool) => !builtTools.includes(tool))

        if (missingBuilds.length > 0) {
            print('warning', `Found ${missingBuilds.length} tools with missing builds:`)
            missingBuilds.forEach((tool) => {
                print('warning', `  - ${tool} (source exists but not built)`)
            })
            this.recommendations.push('Run "./dev-workflow.sh build" to build missing tools')
        } else {
            print('success', 'All source tools have corresponding builds')
        }
    }

    // Check package.json configurations
    checkPackageConfigurations() {
        print('info', 'Checking package configurations...')

        try {
            // Check root package.json
            const rootPkg = JSON.parse(fs.readFileSync(path.join(this.rootDir, 'package.json'), 'utf8'))

            if (!rootPkg.packageManager) {
                this.issues.push('Root package.json missing packageManager field')
            } else if (!rootPkg.packageManager.includes('pnpm')) {
                this.issues.push('Package manager should be pnpm for Flowise')
            }

            // Check components package.json
            const componentsPkg = JSON.parse(fs.readFileSync(path.join(this.rootDir, 'packages/components/package.json'), 'utf8'))

            if (!componentsPkg.scripts?.build) {
                this.issues.push('Components package missing build script')
            }

            // Check server package.json
            const serverPkg = JSON.parse(fs.readFileSync(path.join(this.rootDir, 'packages/server/package.json'), 'utf8'))

            if (!serverPkg.dependencies?.['flowise-components']) {
                this.issues.push('Server package missing flowise-components dependency')
            } else if (!serverPkg.dependencies['flowise-components'].includes('file:')) {
                this.issues.push('Server should use workspace dependency for flowise-components')
            }

            print('success', 'Package configurations checked')
        } catch (err) {
            this.issues.push(`Error reading package.json files: ${err.message}`)
        }
    }

    // Check for custom nodes in source
    checkCustomNodes() {
        print('info', 'Checking custom nodes...')

        const sourceCustomDir = path.join(this.rootDir, 'packages/components/nodes/custom')
        const sourceToolsDir = path.join(this.rootDir, 'packages/components/nodes/tools')

        // Check both custom and tools directories
        let allCustomNodes = []

        if (fs.existsSync(sourceCustomDir)) {
            const customNodes = fs
                .readdirSync(sourceCustomDir, { withFileTypes: true })
                .filter((dirent) => dirent.isDirectory())
                .map((dirent) => dirent.name)
            allCustomNodes = allCustomNodes.concat(customNodes)
        }

        if (fs.existsSync(sourceToolsDir)) {
            const toolNodes = fs
                .readdirSync(sourceToolsDir, { withFileTypes: true })
                .filter((dirent) => dirent.isDirectory())
                .map((dirent) => dirent.name)

            // Filter out standard Flowise tools
            const standardTools = [
                'Calculator',
                'CustomTool',
                'ReadFile',
                'WriteFile',
                'WebScraperTool',
                'GoogleSearchAPI',
                'SerpAPI',
                'BraveSearchAPI',
                'TavilyAPI',
                'Searxng',
                'Serper',
                'SearchApi',
                'Arxiv',
                'WolframAlpha',
                'Gmail',
                'GoogleCalendar',
                'GoogleDocs',
                'GoogleDrive',
                'GoogleSheets',
                'Jira',
                'MicrosoftOutlook',
                'MicrosoftTeams',
                'OpenAPIToolkit',
                'QueryEngineTool',
                'RequestsDelete',
                'RequestsGet',
                'RequestsPost',
                'RequestsPut',
                'RetrieverTool',
                'StripeTool',
                'WebBrowser',
                'ChainTool',
                'ChatflowTool',
                'CodeInterpreterE2B',
                'Composio',
                'CurrentDateTime',
                'ExaSearch',
                'MCP',
                'AgentAsTool'
            ]

            const customToolNodes = toolNodes.filter((tool) => !standardTools.includes(tool))
            allCustomNodes = allCustomNodes.concat(customToolNodes)
        }

        if (allCustomNodes.length === 0) {
            print('info', 'No custom nodes found')
            return
        }

        print('success', `Found ${allCustomNodes.length} custom nodes:`)
        for (const node of allCustomNodes) {
            let nodeFound = false
            let nodeLocation = ''

            // Check in custom directory first
            const customNodeTs = path.join(sourceCustomDir, node, `${node}.ts`)
            if (fs.existsSync(customNodeTs)) {
                nodeFound = true
                nodeLocation = 'custom/'
            } else {
                // Check in tools directory
                const toolNodeTs = path.join(sourceToolsDir, node, `${node}.ts`)
                if (fs.existsSync(toolNodeTs)) {
                    nodeFound = true
                    nodeLocation = 'tools/'
                }
            }

            print('info', `  - ${node} ${nodeFound ? '✅' : '❌ (missing .ts file)'} (${nodeLocation})`)

            if (!nodeFound) {
                this.issues.push(`Custom node ${node} missing TypeScript implementation`)
            }
        }
    }

    // Helper method to get directory size
    getDirectorySize(dirPath) {
        let totalSize = 0

        try {
            const files = fs.readdirSync(dirPath)

            for (const file of files) {
                const filePath = path.join(dirPath, file)
                const stats = fs.statSync(filePath)

                if (stats.isDirectory()) {
                    totalSize += this.getDirectorySize(filePath)
                } else {
                    totalSize += stats.size
                }
            }
        } catch (err) {
            // Ignore errors for inaccessible directories
        }

        return totalSize
    }

    // Main validation method
    async validate() {
        print('info', 'Starting Flowise development environment validation...')
        console.log('')

        this.checkProjectStructure()
        this.checkGhostNodes()
        this.checkWorkspaceLinks()
        this.checkCacheStatus()
        this.checkBuildConsistency()
        this.checkPackageConfigurations()
        this.checkCustomNodes()

        console.log('')
        this.printSummary()
    }

    // Print validation summary
    printSummary() {
        print('info', '='.repeat(60))
        print('info', 'VALIDATION SUMMARY')
        print('info', '='.repeat(60))

        if (this.issues.length === 0) {
            print('success', '✅ No issues found! Development environment looks good.')
        } else {
            print('error', `❌ Found ${this.issues.length} issues:`)
            this.issues.forEach((issue, index) => {
                print('error', `  ${index + 1}. ${issue}`)
            })
        }

        if (this.recommendations.length > 0) {
            console.log('')
            print('info', '💡 Recommendations:')
            this.recommendations.forEach((rec, index) => {
                print('info', `  ${index + 1}. ${rec}`)
            })
        }

        console.log('')
        print('info', '🛠️  Available commands:')
        print('info', '  ./dev-workflow.sh status  - Check detailed status')
        print('info', '  ./dev-workflow.sh ghosts  - Clean ghost nodes')
        print('info', '  ./dev-workflow.sh build   - Force rebuild')
        print('info', '  ./dev-workflow.sh clean   - Clean all caches')
        print('info', '  ./dev-workflow.sh         - Interactive menu')
    }
}

// Main execution
if (require.main === module) {
    const validator = new FlowiseDevValidator()
    validator.validate().catch((err) => {
        print('error', `Validation failed: ${err.message}`)
        process.exit(1)
    })
}

module.exports = FlowiseDevValidator
