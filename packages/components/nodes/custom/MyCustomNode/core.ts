import { INode, INodeData } from '../../../src/Interface'

export class MyCustomNode implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    baseClasses: string[]

    constructor() {
        this.label = 'MyCustomNode'
        this.name = 'mycustomnode'
        this.version = 1.0
        this.type = 'MyCustomNode'
        this.icon = 'tool.svg'
        this.category = 'Tools'
        this.description = 'Custom MyCustomNode node'
        this.baseClasses = [this.type]
    }

    async init(nodeData: INodeData): Promise<any> {
        const input = nodeData.inputs?.input as string
        return `Processed by MyCustomNode: ${input}`
    }
}
