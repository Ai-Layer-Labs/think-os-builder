import { INode, INodeData } from '../../../src/Interface'

export class SoulsPackager implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    baseClasses: string[]

    constructor() {
        this.label = 'Souls Packager'
        this.name = 'soulsPackager'
        this.version = 1.0
        this.type = 'SoulsPackager'
        this.icon = 'souls.svg'
        this.category = 'Tools'
        this.description = 'A custom node for the Souls Packager application.'
        this.baseClasses = [this.type]
    }

    async init(nodeData: INodeData): Promise<any> {
        const input = nodeData.inputs?.input as string
        return `Processed: ${input}`
    }
}
