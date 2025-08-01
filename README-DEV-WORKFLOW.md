# Flowise Custom Node Development - Stable Workflow

## 🎯 Quick Start

### For the Impatient Developer

```bash
# Create a new custom node
./dev-workflow.sh create MyCustomTool

# Build and deploy
./dev-workflow.sh build

# Start development server
./dev-workflow.sh start
```

### For Comprehensive Setup

```bash
# Check current status
node dev-validate.js

# Clean environment if needed
./dev-workflow.sh full-reset

# Create and test
./dev-workflow.sh create TestTool
./dev-workflow.sh build
./dev-workflow.sh start
```

---

## 📋 Available Tools

### 🔧 `dev-validate.js` - Development Environment Validator

Checks for common caching and build issues.

```bash
node dev-validate.js
```

**What it checks:**

-   Project structure integrity
-   Ghost nodes (built files without source)
-   Workspace dependency links
-   Cache status and sizes
-   Build consistency
-   Package.json configurations
-   Custom nodes inventory

### 🛠️ `dev-workflow.sh` - Complete Development Workflow

Interactive menu mode:

```bash
./dev-workflow.sh
```

Command line mode:

```bash
./dev-workflow.sh <command> [args]
```

**Available Commands:**

| Command         | Description                           | Use Case                 |
| --------------- | ------------------------------------- | ------------------------ |
| `clean`         | Clean all caches (Turbo, PNPM, Local) | Cache corruption issues  |
| `rebuild`       | Rebuild workspace from scratch        | Dependency link issues   |
| `create <name>` | Create a new custom node              | Adding new functionality |
| `build`         | Build and deploy custom nodes         | After source changes     |
| `start`         | Start development server              | Testing your nodes       |
| `status`        | Check system status                   | Debugging issues         |
| `ghosts`        | Clean ghost nodes                     | Remove orphaned builds   |
| `list`          | List custom nodes                     | Inventory management     |
| `full-reset`    | Complete clean + rebuild + build      | Nuclear option           |

---

## 🚀 Development Workflow

### 1. Initial Setup (One Time)

```bash
# Clone and setup your Flowise fork
cd electron-flowise/Flowise

# Validate environment
node dev-validate.js

# If issues found, run full reset
./dev-workflow.sh full-reset
```

### 2. Creating a New Custom Node

```bash
# Create new node (interactive)
./dev-workflow.sh create

# Or specify name directly
./dev-workflow.sh create MyCustomTool
```

**Generated Structure:**

```
packages/components/nodes/tools/MyCustomTool/
├── MyCustomTool.ts    # Main implementation
└── tool.svg          # Icon
```

### 3. Development Cycle

```bash
# Edit your TypeScript file
# packages/components/nodes/tools/MyCustomTool/MyCustomTool.ts

# Build changes
./dev-workflow.sh build

# Start server to test
./dev-workflow.sh start

# The server starts with DEV_COMPONENTS_PATH set automatically
# Visit http://localhost:3000 to test your node
```

### 4. Iterative Development

```bash
# Make changes to your .ts file
# Build (this is fast after initial setup)
./dev-workflow.sh build

# Restart server (Ctrl+C then restart)
./dev-workflow.sh start
```

### 5. Troubleshooting

```bash
# Check for issues
node dev-validate.js

# Clean ghost nodes if found
./dev-workflow.sh ghosts

# If build issues persist
./dev-workflow.sh clean
./dev-workflow.sh rebuild
./dev-workflow.sh build
```

---

## 🔍 Common Issues & Solutions

### ❌ Issue: "Changes don't appear in Flowise UI"

**Solution:**

```bash
# Check for ghost nodes
node dev-validate.js

# Clean and rebuild
./dev-workflow.sh full-reset
```

### ❌ Issue: "Build says cache hit but source changed"

**Solution:**

```bash
# Force clean build
./dev-workflow.sh clean
./dev-workflow.sh build
```

### ❌ Issue: "Custom node appears built but no source"

**Solution:**

```bash
# Remove ghost nodes
./dev-workflow.sh ghosts
```

### ❌ Issue: "Workspace dependency errors"

**Solution:**

```bash
# Rebuild workspace links
./dev-workflow.sh rebuild
```

### ❌ Issue: "Server can't find components"

**Solution:**

```bash
# Check workspace links
node dev-validate.js

# If broken, rebuild
./dev-workflow.sh rebuild
```

---

## 🏗️ Custom Node Template

The workflow creates this template structure:

```typescript
import { INode } from '../../../src/Interface'
import { DynamicStructuredTool } from '../CustomTool/core'
import { z } from 'zod'

class YourCustomTool_Tools implements INode {
    label: string = 'Your Custom Tool'
    name: string = 'yourcustomtool'
    version: number = 1.0
    type: string = 'YourCustomTool'
    icon: string = 'tool.svg'
    category: string = 'Tools'
    author: string = 'Your Name'
    description: string = 'Custom tool description'
    baseClasses: string[] = [this.type, 'Tool']

    async init(): Promise<any> {
        const code = `
            // Your custom tool logic here
            const result = \`Hello from YourCustomTool! Input: "\${$input}"\`
            return result
        `

        const obj = {
            name: 'yourcustomtool',
            description: 'Custom tool functionality',
            schema: z.object({
                input: z.string().describe('Input for your tool')
            }),
            code: code
        }

        return new DynamicStructuredTool(obj)
    }
}

module.exports = { nodeClass: YourCustomTool_Tools }
```

---

## 🎛️ Environment Variables

The workflow automatically sets these for development:

```bash
# Set automatically by dev-workflow.sh start
DEV_COMPONENTS_PATH=/path/to/your/packages/components

# For manual server start
export DEV_COMPONENTS_PATH="$(pwd)/packages/components"
pnpm start --SHOW_COMMUNITY_NODES=true
```

---

## 📊 Development Status Monitoring

### Real-time Status Check

```bash
# Quick health check
node dev-validate.js

# Detailed status
./dev-workflow.sh status
```

### Expected Output (Healthy State)

```
✅ No issues found! Development environment looks good.
📁 Source tools: 40 directories
🏗️ Built tools: 40 directories
🔗 Server components: 40 directories
👻 Ghost nodes: 0 found
```

---

## 🧹 Cache Management

### Understanding the 4-Layer Cache System

1. **Turbo Build Cache** - `.turbo/`
2. **PNPM Store Cache** - Global pnpm cache
3. **Local Dist Folder** - `packages/components/dist/`
4. **Server Node Modules** - `packages/server/node_modules/flowise-components/`

### Cache Cleaning Strategy

```bash
# Light cleaning (most common)
./dev-workflow.sh build

# Medium cleaning
./dev-workflow.sh ghosts
./dev-workflow.sh build

# Heavy cleaning (persistent issues)
./dev-workflow.sh clean
./dev-workflow.sh rebuild

# Nuclear option (start fresh)
./dev-workflow.sh full-reset
```

---

## 🚢 Production Deployment

### Option 1: Environment Variable (Recommended)

```bash
# In production environment
export DEV_COMPONENTS_PATH="/path/to/flowise/packages/components"
pnpm start --SHOW_COMMUNITY_NODES=true
```

### Option 2: Copy Script

```bash
# Use existing copy-custom-nodes.js
node copy-custom-nodes.js
```

### Option 3: Fork Components Package

Maintain your own fork of `flowise-components` with custom nodes included.

---

## 🔄 Migration from Old Workflow

If you have existing custom nodes from previous development:

```bash
# 1. Clean ghost nodes
./dev-workflow.sh ghosts

# 2. Recreate your custom nodes
./dev-workflow.sh create YourExistingNode
# Copy your logic from backups into the generated .ts file

# 3. Build and test
./dev-workflow.sh build
./dev-workflow.sh start
```

---

## 📝 Best Practices

### 1. **Always Validate Before Development**

```bash
node dev-validate.js
```

### 2. **Use Descriptive Node Names**

-   ✅ `CompanyDataAnalyzer`
-   ✅ `CustomEmailSender`
-   ❌ `test`, `david`, `tool1`

### 3. **Clean Regularly**

```bash
# Weekly maintenance
./dev-workflow.sh ghosts
```

### 4. **Version Control**

-   Only commit source files in `packages/components/nodes/tools/`
-   Add `packages/components/dist/` to `.gitignore`
-   Never commit built artifacts

### 5. **Development Server Management**

-   Always use `./dev-workflow.sh start` for development
-   This sets the correct environment variables
-   Stop server with Ctrl+C, don't kill the process

---

## 🐛 Debugging Commands

```bash
# Check what's built vs source
./dev-workflow.sh list

# Verify workspace links
ls -la packages/server/node_modules/flowise-components

# Check cache sizes
du -sh .turbo packages/components/dist packages/components/.turbo

# Verify build output
ls -la packages/components/dist/nodes/tools/YourCustomTool/

# Test server loading
DEV_COMPONENTS_PATH="$(pwd)/packages/components" pnpm start --SHOW_COMMUNITY_NODES=true
```

---

## ⚡ Performance Tips

### Faster Builds

-   Use `./dev-workflow.sh build` instead of `pnpm build` for components-only builds
-   Only run `full-reset` when necessary

### Faster Development

-   Keep server running during development
-   Only restart server after building changes
-   Use validation script to catch issues early

### Cache Optimization

-   Let Turbo cache work normally (don't clean unless needed)
-   Only clean specific caches when issues arise

---

## 📞 Support & Troubleshooting

### Getting Help

1. Run `node dev-validate.js` first
2. Check the validation output for recommendations
3. Try the suggested fixes
4. If issues persist, run `./dev-workflow.sh full-reset`

### Reporting Issues

Include this information:

```bash
# System info
node --version
pnpm --version
pwd

# Status
node dev-validate.js
./dev-workflow.sh status
```

---

_This workflow addresses all the caching and build issues identified in the original development guide and provides a stable, reproducible development environment for Flowise custom nodes._
