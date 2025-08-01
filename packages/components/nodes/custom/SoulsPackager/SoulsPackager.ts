import { INode, INodeParams } from '../../../src/Interface'
import { getBaseClasses } from '../../../src/utils'
import { SoulsPackager } from './core'

class SoulsPackager_Custom implements INode {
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
        this.label = 'Souls Packager'
        this.name = 'soulsPackager'
        this.version = 1.0
        this.type = 'SoulsPackager'
        this.icon = 'souls.svg'
        this.category = 'Tools'
        this.author = 'Cascade'
        this.description = 'A custom node for the Souls Packager application.'
        this.baseClasses = [this.type, ...getBaseClasses(SoulsPackager)]
        this.inputs = [
            {
                label: 'Input',
                name: 'input',
                type: 'string',
                description: 'The input string for the Souls Packager node.',
                placeholder: 'Enter input here...'
            }
        ]
    }

    async init(): Promise<any> {
        return new SoulsPackager()
    }
}

module.exports = { nodeClass: SoulsPackager_Custom }
