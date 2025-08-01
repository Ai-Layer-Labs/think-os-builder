import { INode, INodeParams } from '../../../src/Interface'
import { getBaseClasses } from '../../../src/utils'
import { MyCustomNode } from './core'

class MyCustomNode_Custom implements INode {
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
        this.label = 'MyCustomNode'
        this.name = 'mycustomnode'
        this.version = 1.0
        this.type = 'MyCustomNode'
        this.icon = 'tool.svg'
        this.category = 'Tools'
        this.author = 'Your Name'
        this.description = 'Custom MyCustomNode node'
        this.baseClasses = [this.type, ...getBaseClasses(MyCustomNode)]
        this.inputs = [
            {
                label: 'Input',
                name: 'input',
                type: 'string',
                description: 'Input for the MyCustomNode node',
                placeholder: 'Enter input here...'
            }
        ]
    }

    async init(): Promise<any> {
        return new MyCustomNode()
    }
}

module.exports = { nodeClass: MyCustomNode_Custom }
