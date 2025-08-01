#!/bin/bash

# Flowise Custom Node Development Workflow Script
# Addresses multi-layer caching issues identified in the development guide

set -e  # Exit on any error

echo "🚀 Flowise Custom Node Development Workflow"
echo "============================================="

# Function to print colored output
print_status() {
    echo -e "\n\033[1;34m[INFO]\033[0m $1"
}

print_success() {
    echo -e "\033[1;32m[SUCCESS]\033[0m $1"
}

print_warning() {
    echo -e "\033[1;33m[WARNING]\033[0m $1"
}

print_error() {
    echo -e "\033[1;31m[ERROR]\033[0m $1"
}

# Function to clean all caches
clean_all_caches() {
    print_status "🧹 Cleaning all caches (Turbo, PNPM, Local)"
    
    # Stop any running servers first
    print_warning "Make sure to stop any running Flowise servers before continuing!"
    read -p "Press Enter to continue once servers are stopped..."
    
    # Clean Turbo daemon cache
    print_status "Cleaning Turbo daemon cache..."
    pnpm exec turbo daemon clean 2>/dev/null || echo "Turbo daemon clean completed"
    
    # Clean local dist folders
    print_status "Cleaning local dist folders..."
    rm -rf packages/components/dist
    rm -rf packages/server/dist
    
    # Clean server node_modules components (workspace links)
    print_status "Cleaning server workspace links..."
    rm -rf packages/server/node_modules/flowise-components
    
    # Clean pnpm store cache
    print_status "Cleaning PNPM store cache..."
    pnpm store prune
    
    # Clean .turbo cache directories
    print_status "Cleaning .turbo directories..."
    rm -rf .turbo
    rm -rf packages/*/.turbo
    
    print_success "All caches cleaned!"
}

# Function to rebuild workspace
rebuild_workspace() {
    print_status "🔄 Rebuilding workspace from scratch"
    
    # Reinstall dependencies to recreate workspace links
    print_status "Reinstalling dependencies..."
    pnpm install
    
    # Force build components
    print_status "Force building components..."
    pnpm build --filter=flowise-components --force
    
    print_success "Workspace rebuilt!"
}

# Function to create a new custom node
create_custom_node() {
    local node_name=$1
    
    if [[ -z "$node_name" ]]; then
        echo "Usage: create_custom_node <NodeName>"
        return 1
    fi
    
    print_status "🛠️ Creating custom node: $node_name"
    
    local node_dir="packages/components/nodes/custom/$node_name"
    
    if [[ -d "$node_dir" ]]; then
        print_error "Node $node_name already exists!"
        return 1
    fi
    
    # Create node directory
    mkdir -p "$node_dir"
    
    # Create node TypeScript file
    cat > "$node_dir/$node_name.ts" << EOF
import { INode, INodeParams, INodeData } from '../../../src/Interface'
import { getBaseClasses } from '../../../src/utils'
import { ${node_name} } from './core'

class ${node_name}_Custom implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    author: string
    baseClasses: string[]
    inputs: INodeParams[]

    constructor() {
        this.label = '$node_name'
        this.name = '$(echo $node_name | tr '[:upper:]' '[:lower:]')'
        this.version = 1.0
        this.type = '$node_name'
        this.icon = 'tool.svg'
        this.category = 'Tools'
        this.author = 'Your Name'
        this.description = 'Custom $node_name node'
        this.baseClasses = [this.type, ...getBaseClasses($node_name)]
        this.inputs = [
            {
                label: 'Input',
                name: 'input',
                type: 'string',
                description: 'Input for the $node_name node',
                placeholder: 'Enter input here...'
            }
        ]
    }

    async init(): Promise<any> {
        return new $node_name()
    }
}

module.exports = { nodeClass: ${node_name}_Custom }
EOF

    # Create core TypeScript file  
    cat > "$node_dir/core.ts" << EOF
import { INode, INodeData } from '../../../src/Interface'

export class $node_name implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    baseClasses: string[]

    constructor() {
        this.label = '$node_name'
        this.name = '$(echo $node_name | tr '[:upper:]' '[:lower:]')'
        this.version = 1.0
        this.type = '$node_name'
        this.icon = 'tool.svg'
        this.category = 'Tools'
        this.description = 'Custom $node_name node'
        this.baseClasses = [this.type]
    }

    async init(nodeData: INodeData): Promise<any> {
        const input = nodeData.inputs?.input as string
        return \`Processed by $node_name: \${input}\`
    }
}
EOF

    # Create icon file (simple SVG)
    cat > "$node_dir/tool.svg" << EOF
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
</svg>
EOF
    
    print_success "Created custom node: $node_name"
    print_status "Files created:"
    echo "  - $node_dir/$node_name.ts"
    echo "  - $node_dir/core.ts"
    echo "  - $node_dir/tool.svg"
}

# Function to build and deploy custom nodes
build_and_deploy() {
    print_status "🏗️ Building and deploying custom nodes"
    
    # Force build components
    print_status "Building components..."
    pnpm build --filter=flowise-components --force
    
    # Verify build
    if [[ ! -d "packages/components/dist/nodes/tools" ]]; then
        print_error "Build failed - dist folder not created!"
        return 1
    fi
    
    # List what was built
    print_status "Built tools:"
    ls -1 packages/components/dist/nodes/tools/ | grep -v "^total" || echo "No tools found"
    
    print_success "Build completed!"
}

# Function to start development server
start_dev_server() {
    print_status "🖥️ Starting development server"
    
    # Set environment variable for development
    export DEV_COMPONENTS_PATH="$(pwd)/packages/components"
    
    print_status "Environment variables set:"
    echo "  DEV_COMPONENTS_PATH=$DEV_COMPONENTS_PATH"
    
    print_status "Starting server with community nodes enabled..."
    print_warning "Server will start in foreground. Press Ctrl+C to stop."
    
    # Start the server
    pnpm start --SHOW_COMMUNITY_NODES=true
}

# Function to check system status
check_status() {
    print_status "🔍 Checking development environment status"
    
    echo ""
    echo "📋 System Information:"
    echo "  Node version: $(node --version)"
    echo "  PNPM version: $(pnpm --version)"
    echo "  Current directory: $(pwd)"
    
    echo ""
    echo "📁 Directory Status:"
    echo "  Source tools: $(ls packages/components/nodes/tools/ 2>/dev/null | wc -l || echo "0") directories"
    echo "  Built tools: $(ls packages/components/dist/nodes/tools/ 2>/dev/null | wc -l || echo "0") directories"
    echo "  Server components: $(ls packages/server/node_modules/flowise-components/dist/nodes/tools/ 2>/dev/null | wc -l || echo "0") directories"
    
    echo ""
    echo "🔧 Cache Status:"
    echo "  Components dist exists: $(test -d packages/components/dist && echo "✅ Yes" || echo "❌ No")"
    echo "  Server components exists: $(test -d packages/server/node_modules/flowise-components && echo "✅ Yes" || echo "❌ No")"
    echo "  Turbo cache exists: $(test -d .turbo && echo "✅ Yes" || echo "❌ No")"
    
    # Check for ghost nodes (built but no source)
    echo ""
    echo "👻 Ghost Nodes Check (built without source):"
    if [[ -d packages/components/dist/nodes/tools ]]; then
        for built_tool in packages/components/dist/nodes/tools/*/; do
            tool_name=$(basename "$built_tool")
            if [[ ! -d "packages/components/nodes/tools/$tool_name" ]]; then
                echo "  ⚠️  $tool_name (exists in dist but no source)"
            fi
        done
    else
        echo "  No dist folder found"
    fi
}

# Function to clean ghost nodes
clean_ghost_nodes() {
    print_status "👻 Cleaning ghost nodes (built files without source)"
    
    if [[ ! -d packages/components/dist/nodes/tools ]]; then
        print_warning "No dist folder found - nothing to clean"
        return
    fi
    
    local found_ghosts=false
    
    for built_tool in packages/components/dist/nodes/tools/*/; do
        tool_name=$(basename "$built_tool")
        if [[ ! -d "packages/components/nodes/tools/$tool_name" ]]; then
            print_warning "Removing ghost node: $tool_name"
            rm -rf "$built_tool"
            found_ghosts=true
        fi
    done
    
    if [[ "$found_ghosts" == "false" ]]; then
        print_success "No ghost nodes found!"
    else
        print_success "Ghost nodes cleaned!"
    fi
}

# Function to list custom nodes
list_custom_nodes() {
    print_status "📝 Custom Node Inventory"
    
    echo ""
    echo "🔧 Source Nodes (in packages/components/nodes/tools/):"
    if [[ -d packages/components/nodes/tools ]]; then
        for tool_dir in packages/components/nodes/tools/*/; do
            if [[ -d "$tool_dir" ]]; then
                tool_name=$(basename "$tool_dir")
                # Skip standard tools, focus on likely custom ones
                if [[ ! "$tool_name" =~ ^(Calculator|CustomTool|ReadFile|WriteFile|WebScraperTool|GoogleSearchAPI|SerpAPI|BraveSearchAPI|TavilyAPI|Searxng|Serper|SearchApi|Arxiv|WolframAlpha)$ ]]; then
                    echo "  📁 $tool_name"
                    if [[ -f "$tool_dir/$tool_name.ts" ]]; then
                        echo "    ✅ TypeScript file exists"
                    else
                        echo "    ❌ No TypeScript file found"
                    fi
                fi
            fi
        done
    else
        echo "  No source directory found"
    fi
    
    echo ""
    echo "🏗️ Built Nodes (in packages/components/dist/nodes/tools/):"
    if [[ -d packages/components/dist/nodes/tools ]]; then
        for tool_dir in packages/components/dist/nodes/tools/*/; do
            if [[ -d "$tool_dir" ]]; then
                tool_name=$(basename "$tool_dir")
                # Skip standard tools
                if [[ ! "$tool_name" =~ ^(Calculator|CustomTool|ReadFile|WriteFile|WebScraperTool|GoogleSearchAPI|SerpAPI|BraveSearchAPI|TavilyAPI|Searxng|Serper|SearchApi|Arxiv|WolframAlpha)$ ]]; then
                    echo "  🔨 $tool_name"
                    if [[ -f "$tool_dir/$tool_name.js" ]]; then
                        echo "    ✅ JavaScript file exists"
                    else
                        echo "    ❌ No JavaScript file found"
                    fi
                fi
            fi
        done
    else
        echo "  No dist directory found"
    fi
}

# Main menu
show_menu() {
    echo ""
    echo "🎯 Available Commands:"
    echo "  1. clean       - Clean all caches (Turbo, PNPM, Local)"
    echo "  2. rebuild     - Rebuild workspace from scratch"
    echo "  3. create      - Create a new custom node"
    echo "  4. build       - Build and deploy custom nodes"
    echo "  5. start       - Start development server"
    echo "  6. status      - Check system status"
    echo "  7. ghosts      - Clean ghost nodes"
    echo "  8. list        - List custom nodes"
    echo "  9. full-reset  - Complete clean + rebuild + build"
    echo "  0. exit        - Exit script"
    echo ""
}

# Main execution
if [[ $# -eq 0 ]]; then
    # Interactive mode
    while true; do
        show_menu
        read -p "Choose an option (0-9): " choice
        
        case $choice in
            1)
                clean_all_caches
                ;;
            2)
                rebuild_workspace
                ;;
            3)
                read -p "Enter custom node name (e.g., MyCustomTool): " node_name
                create_custom_node "$node_name"
                ;;
            4)
                build_and_deploy
                ;;
            5)
                start_dev_server
                ;;
            6)
                check_status
                ;;
            7)
                clean_ghost_nodes
                ;;
            8)
                list_custom_nodes
                ;;
            9)
                print_status "🔄 Performing complete reset..."
                clean_all_caches
                rebuild_workspace
                build_and_deploy
                print_success "Complete reset finished!"
                ;;
            0)
                print_status "👋 Goodbye!"
                exit 0
                ;;
            *)
                print_error "Invalid option. Please choose 0-9."
                ;;
        esac
    done
else
    # Command line mode
    case $1 in
        clean)
            clean_all_caches
            ;;
        rebuild)
            rebuild_workspace
            ;;
        create)
            create_custom_node "$2"
            ;;
        build)
            build_and_deploy
            ;;
        start)
            start_dev_server
            ;;
        status)
            check_status
            ;;
        ghosts)
            clean_ghost_nodes
            ;;
        list)
            list_custom_nodes
            ;;
        full-reset)
            clean_all_caches
            rebuild_workspace
            build_and_deploy
            ;;
        *)
            echo "Usage: $0 [clean|rebuild|create <name>|build|start|status|ghosts|list|full-reset]"
            exit 1
            ;;
    esac
fi 