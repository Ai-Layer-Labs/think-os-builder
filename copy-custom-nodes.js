#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

function copyRecursive(src, dest) {
    if (!fs.existsSync(src)) {
        console.log(`Source not found: ${src}`)
        return
    }

    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true })
    }

    const entries = fs.readdirSync(src, { withFileTypes: true })

    for (let entry of entries) {
        const srcPath = path.join(src, entry.name)
        const destPath = path.join(dest, entry.name)

        if (entry.isDirectory()) {
            copyRecursive(srcPath, destPath)
        } else {
            fs.copyFileSync(srcPath, destPath)
        }
    }
}

console.log('📦 Copying custom nodes to production location...')

// Copy our custom nodes to the installed package
const customNodesSource = path.join(__dirname, 'packages/components/dist/nodes/tools')
const productionDest = path.join(__dirname, 'node_modules/flowise-components/dist/nodes/tools')

// Only copy our custom nodes (not overwrite everything)
const customNodes = ['Davidtest'] // Add your custom node folder names here

customNodes.forEach((nodeName) => {
    const srcPath = path.join(customNodesSource, nodeName)
    const destPath = path.join(productionDest, nodeName)

    if (fs.existsSync(srcPath)) {
        copyRecursive(srcPath, destPath)
        console.log(`✅ Copied ${nodeName} to production`)
    } else {
        console.log(`⚠️  Custom node not found: ${nodeName}`)
    }
})

console.log('🎉 Custom nodes copied successfully!')
