# Flowise Custom Node Development Guide

## 🎯 Quick Start

### Create → Build → Deploy

```bash
# 1. Create a new custom node
./dev-workflow.sh create MyCustomNode

# 2. Build it
./dev-workflow.sh build

# 3. Start server to test
./dev-workflow.sh start
```

---

## 📁 Clean Directory Structure

Custom nodes go in the **`custom/`** directory (not mixed with built-in tools):

```
packages/components/nodes/custom/MyCustomNode/
├── MyCustomNode.ts    # Node interface (MyCustomNode_Custom class)
├── core.ts           # Business logic (MyCustomNode class)
└── tool.svg          # Custom icon
```

---

## 🛠️ Development Workflow

### Method 1: Enhanced Workflow (Recommended)

```bash
# Check environment health
node dev-validate.js

# Create new node
./dev-workflow.sh create MyAwesomeTool

# Edit the generated files:
# - packages/components/nodes/custom/MyAwesomeTool/MyAwesomeTool.ts
# - packages/components/nodes/custom/MyAwesomeTool/core.ts

# Build and test
./dev-workflow.sh build
./dev-workflow.sh start
```

### Method 2: Simple Approach (When Environment is Clean)

```bash
# Create node manually or with workflow
./dev-workflow.sh create MyTool

# Standard Flowise build
pnpm build

# Start server
pnpm start --SHOW_COMMUNITY_NODES=true
```

---

## 📝 Custom Node Template

The workflow generates this clean structure:

### Main Node File (`MyNode.ts`)

```typescript
import { INode, INodeParams, INodeData } from '../../../src/Interface'
import { getBaseClasses } from '../../../src/utils'
import { MyNode } from './core'

class MyNode_Custom implements INode {
    label: string = 'My Node'
    name: string = 'mynode'
    version: number = 1.0
    type: string = 'MyNode'
    icon: string = 'tool.svg'
    category: string = 'Tools'
    author: string = 'Your Name'
    description: string = 'Custom MyNode node'
    baseClasses: string[] = [this.type, ...getBaseClasses(MyNode)]
    inputs: INodeParams[] = [
        {
            label: 'Input',
            name: 'input',
            type: 'string',
            description: 'Input for the MyNode node',
            placeholder: 'Enter input here...'
        }
    ]

    async init(): Promise<any> {
        return new MyNode()
    }
}

module.exports = { nodeClass: MyNode_Custom }
```

### Core Logic File (`core.ts`)

```typescript
import { INode, INodeData } from '../../../src/Interface'

export class MyNode implements INode {
    label: string = 'My Node'
    name: string = 'mynode'
    version: number = 1.0
    type: string = 'MyNode'
    icon: string = 'tool.svg'
    category: string = 'Tools'
    description: string = 'Custom MyNode node'
    baseClasses: string[] = [this.type]

    async init(nodeData: INodeData): Promise<any> {
        const input = nodeData.inputs?.input as string

        // Your custom logic here
        return `Processed by MyNode: ${input}`
    }
}
```

---

## 🚀 Deployment Options

### Development (Local Testing)

```bash
# Use development environment variable (automatically set by workflow)
./dev-workflow.sh start
```

### Production Option 1: Environment Variable

```bash
export DEV_COMPONENTS_PATH="/path/to/flowise/packages/components"
pnpm start --SHOW_COMMUNITY_NODES=true
```

### Production Option 2: Copy Script

```bash
# Use existing copy script (update it with your custom nodes)
node copy-custom-nodes.js
```

---

## 🔧 Available Commands

### Development Workflow Commands

```bash
./dev-workflow.sh                    # Interactive menu
./dev-workflow.sh create NodeName    # Create new custom node
./dev-workflow.sh build             # Build components
./dev-workflow.sh start             # Start development server
./dev-workflow.sh status            # Check system status
./dev-workflow.sh ghosts            # Clean orphaned build files
./dev-workflow.sh clean             # Clean all caches
./dev-workflow.sh rebuild           # Rebuild workspace from scratch
./dev-workflow.sh full-reset        # Nuclear option - complete reset
```

### Validation Commands

```bash
node dev-validate.js                # Check environment health
```

---

## 🐛 Troubleshooting

### Issue: Custom node doesn't appear in UI

```bash
# Check what's actually built
node dev-validate.js

# If ghost nodes found:
./dev-workflow.sh ghosts

# If workspace sync issues:
./dev-workflow.sh rebuild
```

### Issue: Build fails with TypeScript errors

```bash
# Check specific error and fix in source files
# Common fix needed: import syntax in UsageCacheManager.ts
# Should be: import Keyv from 'keyv' (not require syntax)
```

### Issue: Changes don't reflect after build

```bash
# Check for cache issues
./dev-workflow.sh status

# Nuclear option:
./dev-workflow.sh full-reset
```

### Issue: Server loads old version of custom node

```bash
# Workspace sync problem - rebuild links
./dev-workflow.sh rebuild

# Restart server
# Ctrl+C then ./dev-workflow.sh start
```

---

## ✅ Best Practices

### 1. **Use Custom Directory**

-   ✅ Put custom nodes in `packages/components/nodes/custom/`
-   ❌ Don't mix with built-in tools in `tools/`

### 2. **Follow Naming Convention**

-   ✅ Main class: `MyNode_Custom`
-   ✅ Core class: `MyNode`
-   ✅ Directory: `MyNode/`

### 3. **Validate Environment**

```bash
# Always check before development
node dev-validate.js
```

### 4. **Clean Development**

```bash
# Weekly maintenance
./dev-workflow.sh ghosts
```

### 5. **Version Control**

```bash
# Only commit source files
git add packages/components/nodes/custom/

# Don't commit built files
# Add to .gitignore: packages/components/dist/
```

---

## 🎯 Quick Reference

| Task                  | Command                             |
| --------------------- | ----------------------------------- |
| **Health Check**      | `node dev-validate.js`              |
| **Create Node**       | `./dev-workflow.sh create NodeName` |
| **Build Changes**     | `./dev-workflow.sh build`           |
| **Test Changes**      | `./dev-workflow.sh start`           |
| **Fix Cache Issues**  | `./dev-workflow.sh rebuild`         |
| **Clean Ghost Nodes** | `./dev-workflow.sh ghosts`          |
| **Nuclear Reset**     | `./dev-workflow.sh full-reset`      |

---

## 🏗️ Example: Creating a Calculator Node

```bash
# 1. Create the node
./dev-workflow.sh create SimpleCalculator

# 2. Edit the core logic
# File: packages/components/nodes/custom/SimpleCalculator/core.ts
```

```typescript
async init(nodeData: INodeData): Promise<any> {
    const expression = nodeData.inputs?.input as string

    try {
        // Simple evaluation (use a proper math parser in production)
        const result = eval(expression)
        return `Result: ${result}`
    } catch (error) {
        return `Error: Invalid expression`
    }
}
```

```bash
# 3. Build and test
./dev-workflow.sh build
./dev-workflow.sh start

# 4. Open browser to http://localhost:3000
# Your SimpleCalculator node should appear in the Tools category
```

---

## 📊 Environment Health Indicators

### ✅ Good State

```
✅ No issues found! Development environment looks good.
✅ No ghost nodes found
✅ All source tools have corresponding builds
✅ Workspace link exists
```

### ⚠️ Needs Attention

```
⚠️ Found X ghost nodes
⚠️ Build consistency issues
⚠️ Workspace link missing
```

### 🔧 Action Required

```
❌ TypeScript compilation errors
❌ Missing required directories
❌ Corrupted workspace dependencies
```

---

_This guide covers the enhanced development workflow that handles all the caching and build issues identified during development. The workflow provides both simple and nuclear options for different scenarios._

**Need Help?** Run `./dev-workflow.sh` for an interactive menu or `node dev-validate.js` for environment diagnosis.
