import { ICommonObject, removeFolderFromStorage } from 'flowise-components'
import { StatusCodes } from 'http-status-codes'
import { In, QueryRunner } from 'typeorm'
import { ChatflowType, IReactFlowObject } from '../../Interface'
import { FLOWISE_COUNTER_STATUS, FLOWISE_METRIC_COUNTERS } from '../../Interface.Metrics'
import { UsageCacheManager } from '../../UsageCacheManager'
import { ChatFlow } from '../../database/entities/ChatFlow'
import { ChatMessage } from '../../database/entities/ChatMessage'
import { ChatMessageFeedback } from '../../database/entities/ChatMessageFeedback'
import { UpsertHistory } from '../../database/entities/UpsertHistory'
import { Workspace } from '../../enterprise/database/entities/workspace.entity'
import { getWorkspaceSearchOptions } from '../../enterprise/utils/ControllerServiceUtils'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import { getErrorMessage } from '../../errors/utils'
import documentStoreService from '../../services/documentstore'
import { constructGraphs, getAppVersion, getEndingNodes, getTelemetryFlowObj, isFlowValidForStream } from '../../utils'
import { containsBase64File, updateFlowDataWithFilePaths } from '../../utils/fileRepository'
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'
import { utilGetUploadsConfig } from '../../utils/getUploadsConfig'
import logger from '../../utils/logger'
import { checkUsageLimit, updateStorageUsage } from '../../utils/quotaUsage'

// Think OS Enhancement Helper
async function enhanceWithThinkOSMetadata(chatflows: ChatFlow[]): Promise<any[]> {
    try {
        const appServer = getRunningExpressApp()
        const baseURL = process.env.FLOWISE_URL || 'http://localhost:3000'

        return await Promise.all(
            chatflows.map(async (chatflow) => {
                try {
                    // Parse flow data
                    const flowData: IReactFlowObject = JSON.parse(chatflow.flowData)
                    const nodes = flowData.nodes || []
                    const edges = flowData.edges || []

                    // Check for custom Think OS config
                    let customThinkOSConfig: any = {}
                    if (chatflow.apiConfig) {
                        try {
                            const apiConfig = JSON.parse(chatflow.apiConfig)
                            customThinkOSConfig = apiConfig.thinkOS || {}
                        } catch (e) {
                            // Ignore JSON parse errors
                        }
                    }

                    // Build Think OS metadata with custom overrides
                    const baseCompatibility = generateCompatibilityInfo(chatflow.type, nodes)
                    const baseStructure = analyzeFlowStructure(nodes, edges)
                    const baseRecommendations = generateRecommendations(chatflow.type, nodes)

                    // Extract user-friendly description for Think OS
                    const thinkOSDescription = extractThinkOSDescription(chatflow, customThinkOSConfig, nodes)

                    const thinkOSMetadata = {
                        description: thinkOSDescription,
                        compatibility: {
                            ...baseCompatibility,
                            ...(customThinkOSConfig.compatibility || {})
                        },
                        api: {
                            endpoint: `${baseURL}/api/v1/prediction/${chatflow.id}`,
                            methods: ['POST'],
                            authentication: !!chatflow.apikeyid,
                            streaming: await checkStreamingCapability(chatflow),
                            uploads: await checkUploadCapability(chatflow.id),
                            ...(customThinkOSConfig.api || {})
                        },
                        structure: {
                            ...baseStructure,
                            ...(customThinkOSConfig.structure || {})
                        },
                        thinkOSReady: customThinkOSConfig.thinkOSReady !== undefined ? customThinkOSConfig.thinkOSReady : true,
                        recommendations: customThinkOSConfig.recommendations || baseRecommendations,
                        // Add custom metadata if provided
                        ...(customThinkOSConfig.custom || {})
                    }

                    // Return enhanced chatflow
                    return {
                        ...chatflow,
                        thinkOS: thinkOSMetadata
                    }
                } catch (error) {
                    console.warn(`Failed to enhance chatflow ${chatflow.id} with Think OS metadata:`, error)
                    // Return original chatflow with basic Think OS info
                    return {
                        ...chatflow,
                        thinkOS: {
                            compatibility: { level: 'Unknown', error: 'Failed to analyze' },
                            thinkOSReady: false
                        }
                    }
                }
            })
        )
    } catch (error) {
        console.error('Failed to enhance chatflows with Think OS metadata:', error)
        return chatflows
    }
}

function generateCompatibilityInfo(type: ChatflowType | undefined, nodes: any[]) {
    const compatibility = {
        level: 'Basic',
        score: 0,
        features: [] as string[],
        limitations: [] as string[]
    }

    // Type-based compatibility
    switch (type) {
        case 'AGENTFLOW':
            compatibility.level = 'Excellent'
            compatibility.score = 95
            compatibility.features.push('Multi-Agent Workflows', 'Advanced Reasoning', 'Tool Integration')
            break
        case 'MULTIAGENT':
            compatibility.level = 'High'
            compatibility.score = 85
            compatibility.features.push('Sequential Agents', 'Agent Coordination')
            break
        case 'ASSISTANT':
            compatibility.level = 'Medium'
            compatibility.score = 70
            compatibility.features.push('Custom Assistant', 'Structured Responses')
            compatibility.limitations.push('Limited agent capabilities')
            break
        default:
            compatibility.level = 'Basic'
            compatibility.score = 50
            compatibility.features.push('Basic Chat', 'Simple Workflows')
            compatibility.limitations.push('No native agent support')
    }

    // Node-based enhancements
    const hasAgents = nodes.some((node) => node.data?.category?.includes('Agent'))
    const hasTools = nodes.some((node) => node.data?.category?.includes('Tool'))
    const hasMemory = nodes.some((node) => node.data?.category?.includes('Memory'))

    if (hasAgents) {
        compatibility.features.push('Agent Processing')
        compatibility.score += 5
    }
    if (hasTools) {
        compatibility.features.push('External Tools')
        compatibility.score += 5
    }
    if (hasMemory) {
        compatibility.features.push('Memory/Context')
        compatibility.score += 5
    }

    return compatibility
}

function analyzeFlowStructure(nodes: any[], edges: any[]) {
    return {
        nodeCount: nodes.length,
        complexity: nodes.length > 15 ? 'Complex' : nodes.length > 8 ? 'Moderate' : 'Simple',
        hasAgents: nodes.some((node) => node.data?.category?.includes('Agent')),
        hasMemory: nodes.some((node) => node.data?.category?.includes('Memory')),
        hasTools: nodes.some((node) => node.data?.category?.includes('Tool')),
        edgeCount: edges.length
    }
}

function generateRecommendations(type: ChatflowType | undefined, nodes: any[]): string[] {
    const recommendations = []

    if (type !== 'AGENTFLOW') {
        recommendations.push('Consider upgrading to AgentFlow for optimal Think OS integration')
    }

    if (!nodes.some((node) => node.data?.category?.includes('Memory'))) {
        recommendations.push('Add memory components for better conversation context')
    }

    if (!nodes.some((node) => node.data?.category?.includes('Tool'))) {
        recommendations.push('Add tool nodes for external API integration')
    }

    return recommendations
}

function extractThinkOSDescription(chatflow: ChatFlow, customConfig: any, nodes: any[]): string {
    // Priority 1: Use category field as user-set description
    if (chatflow.category && chatflow.category.trim()) {
        return chatflow.category.trim()
    }

    // Priority 2: Custom description from API config (fallback)
    if (customConfig.description) {
        return customConfig.description
    }

    // Priority 3: Extract from system message in flow
    try {
        const startNodes = nodes.filter(
            (node) =>
                node.data?.name?.toLowerCase().includes('start') ||
                node.data?.category === 'Input Nodes' ||
                node.data?.type?.toLowerCase().includes('prompt')
        )

        for (const node of startNodes) {
            if (node.data?.inputs?.systemMessage) {
                const message = node.data.inputs.systemMessage
                if (typeof message === 'string' && message.length > 0) {
                    return message.length > 200 ? message.substring(0, 200) + '...' : message
                }
            }
        }
    } catch (error) {
        // Ignore parsing errors
    }

    // Priority 4: Generate from chatflow name and type
    const typeDescription =
        {
            AGENTFLOW: 'Advanced multi-agent workflow',
            MULTIAGENT: 'Sequential agent system',
            ASSISTANT: 'AI assistant chatbot',
            CHATFLOW: 'Conversational AI flow'
        }[chatflow.type || 'CHATFLOW'] || 'AI chatflow'

    return `${typeDescription}: ${chatflow.name}`
}

async function checkStreamingCapability(chatflow: ChatFlow): Promise<boolean> {
    try {
        // Use existing Flowise streaming validation
        return await checkIfChatflowIsValidForStreaming(chatflow.id).then((result) => result.isStreaming)
    } catch {
        return false
    }
}

async function checkUploadCapability(chatflowId: string): Promise<boolean> {
    try {
        // Use existing Flowise upload validation
        const result = await checkIfChatflowIsValidForUploads(chatflowId)
        return result.isUploadEnabled || false
    } catch {
        return false
    }
}

// Check if chatflow valid for streaming
const checkIfChatflowIsValidForStreaming = async (chatflowId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        //**
        const chatflow = await appServer.AppDataSource.getRepository(ChatFlow).findOneBy({
            id: chatflowId
        })
        if (!chatflow) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Chatflow ${chatflowId} not found`)
        }

        /* Check for post-processing settings, if available isStreamValid is always false */
        let chatflowConfig: ICommonObject = {}
        if (chatflow.chatbotConfig) {
            chatflowConfig = JSON.parse(chatflow.chatbotConfig)
            if (chatflowConfig?.postProcessing?.enabled === true) {
                return { isStreaming: false }
            }
        }

        if (chatflow.type === 'AGENTFLOW') {
            return { isStreaming: true }
        }

        /*** Get Ending Node with Directed Graph  ***/
        const flowData = chatflow.flowData
        const parsedFlowData: IReactFlowObject = JSON.parse(flowData)
        const nodes = parsedFlowData.nodes
        const edges = parsedFlowData.edges
        const { graph, nodeDependencies } = constructGraphs(nodes, edges)

        const endingNodes = getEndingNodes(nodeDependencies, graph, nodes)

        let isStreaming = false
        for (const endingNode of endingNodes) {
            const endingNodeData = endingNode.data
            const isEndingNode = endingNodeData?.outputs?.output === 'EndingNode'
            // Once custom function ending node exists, flow is always unavailable to stream
            if (isEndingNode) {
                return { isStreaming: false }
            }
            isStreaming = isFlowValidForStream(nodes, endingNodeData)
        }

        // If it is a Multi/Sequential Agents, always enable streaming
        if (endingNodes.filter((node) => node.data.category === 'Multi Agents' || node.data.category === 'Sequential Agents').length > 0) {
            return { isStreaming: true }
        }

        const dbResponse = { isStreaming: isStreaming }
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.checkIfChatflowIsValidForStreaming - ${getErrorMessage(error)}`
        )
    }
}

// Check if chatflow valid for uploads
const checkIfChatflowIsValidForUploads = async (chatflowId: string): Promise<any> => {
    try {
        const dbResponse = await utilGetUploadsConfig(chatflowId)
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.checkIfChatflowIsValidForUploads - ${getErrorMessage(error)}`
        )
    }
}

const deleteChatflow = async (chatflowId: string, orgId: string, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()

        const dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).delete({ id: chatflowId })

        // Update document store usage
        await documentStoreService.updateDocumentStoreUsage(chatflowId, undefined, workspaceId)

        // Delete all chat messages
        await appServer.AppDataSource.getRepository(ChatMessage).delete({ chatflowid: chatflowId })

        // Delete all chat feedback
        await appServer.AppDataSource.getRepository(ChatMessageFeedback).delete({ chatflowid: chatflowId })

        // Delete all upsert history
        await appServer.AppDataSource.getRepository(UpsertHistory).delete({ chatflowid: chatflowId })

        try {
            // Delete all uploads corresponding to this chatflow
            const { totalSize } = await removeFolderFromStorage(orgId, chatflowId)
            await updateStorageUsage(orgId, workspaceId, totalSize, appServer.usageCacheManager)
        } catch (e) {
            logger.error(`[server]: Error deleting file storage for chatflow ${chatflowId}`)
        }
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.deleteChatflow - ${getErrorMessage(error)}`
        )
    }
}

const getAllChatflows = async (
    type?: ChatflowType,
    workspaceId?: string,
    page: number = -1,
    limit: number = -1,
    includeThinkOS: boolean = false
) => {
    try {
        const appServer = getRunningExpressApp()

        const queryBuilder = appServer.AppDataSource.getRepository(ChatFlow)
            .createQueryBuilder('chat_flow')
            .orderBy('chat_flow.updatedDate', 'DESC')

        if (page > 0 && limit > 0) {
            queryBuilder.skip((page - 1) * limit)
            queryBuilder.take(limit)
        }
        if (type === 'MULTIAGENT') {
            queryBuilder.andWhere('chat_flow.type = :type', { type: 'MULTIAGENT' })
        } else if (type === 'AGENTFLOW') {
            queryBuilder.andWhere('chat_flow.type = :type', { type: 'AGENTFLOW' })
        } else if (type === 'ASSISTANT') {
            queryBuilder.andWhere('chat_flow.type = :type', { type: 'ASSISTANT' })
        } else if (type === 'CHATFLOW') {
            // fetch all chatflows that are not agentflow
            queryBuilder.andWhere('chat_flow.type = :type', { type: 'CHATFLOW' })
        }
        if (workspaceId) queryBuilder.andWhere('chat_flow.workspaceId = :workspaceId', { workspaceId })
        const [data, total] = await queryBuilder.getManyAndCount()

        // Enhance with Think OS metadata if requested
        const enhancedData = includeThinkOS ? await enhanceWithThinkOSMetadata(data) : data

        if (page > 0 && limit > 0) {
            return { data: enhancedData, total }
        } else {
            return enhancedData
        }
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.getAllChatflows - ${getErrorMessage(error)}`
        )
    }
}

async function getAllChatflowsCountByOrganization(type: ChatflowType, organizationId: string): Promise<number> {
    try {
        const appServer = getRunningExpressApp()

        const workspaces = await appServer.AppDataSource.getRepository(Workspace).findBy({ organizationId })
        const workspaceIds = workspaces.map((workspace) => workspace.id)
        const chatflowsCount = await appServer.AppDataSource.getRepository(ChatFlow).countBy({
            type,
            workspaceId: In(workspaceIds)
        })

        return chatflowsCount
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.getAllChatflowsCountByOrganization - ${getErrorMessage(error)}`
        )
    }
}

const getAllChatflowsCount = async (type?: ChatflowType, workspaceId?: string): Promise<number> => {
    try {
        const appServer = getRunningExpressApp()
        if (type) {
            const dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).countBy({
                type,
                ...getWorkspaceSearchOptions(workspaceId)
            })
            return dbResponse
        }
        const dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).countBy(getWorkspaceSearchOptions(workspaceId))
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.getAllChatflowsCount - ${getErrorMessage(error)}`
        )
    }
}

const getChatflowByApiKey = async (apiKeyId: string, keyonly?: unknown): Promise<any> => {
    try {
        // Here we only get chatflows that are bounded by the apikeyid and chatflows that are not bounded by any apikey
        const appServer = getRunningExpressApp()
        let query = appServer.AppDataSource.getRepository(ChatFlow)
            .createQueryBuilder('cf')
            .where('cf.apikeyid = :apikeyid', { apikeyid: apiKeyId })
        if (keyonly === undefined) {
            query = query.orWhere('cf.apikeyid IS NULL').orWhere('cf.apikeyid = ""')
        }

        const dbResponse = await query.orderBy('cf.name', 'ASC').getMany()
        if (dbResponse.length < 1) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Chatflow not found in the database!`)
        }
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.getChatflowByApiKey - ${getErrorMessage(error)}`
        )
    }
}

const getChatflowById = async (chatflowId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).findOneBy({
            id: chatflowId
        })
        if (!dbResponse) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Chatflow ${chatflowId} not found in the database!`)
        }
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.getChatflowById - ${getErrorMessage(error)}`
        )
    }
}

const saveChatflow = async (
    newChatFlow: ChatFlow,
    orgId: string,
    workspaceId: string,
    subscriptionId: string,
    usageCacheManager: UsageCacheManager
): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()

        let dbResponse: ChatFlow
        if (containsBase64File(newChatFlow)) {
            // we need a 2-step process, as we need to save the chatflow first and then update the file paths
            // this is because we need the chatflow id to create the file paths

            // step 1 - save with empty flowData
            const incomingFlowData = newChatFlow.flowData
            newChatFlow.flowData = JSON.stringify({})
            const chatflow = appServer.AppDataSource.getRepository(ChatFlow).create(newChatFlow)
            const step1Results = await appServer.AppDataSource.getRepository(ChatFlow).save(chatflow)

            // step 2 - convert base64 to file paths and update the chatflow
            step1Results.flowData = await updateFlowDataWithFilePaths(
                step1Results.id,
                incomingFlowData,
                orgId,
                workspaceId,
                subscriptionId,
                usageCacheManager
            )
            await _checkAndUpdateDocumentStoreUsage(step1Results, newChatFlow.workspaceId)
            dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).save(step1Results)
        } else {
            const chatflow = appServer.AppDataSource.getRepository(ChatFlow).create(newChatFlow)
            dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).save(chatflow)
        }
        await appServer.telemetry.sendTelemetry(
            'chatflow_created',
            {
                version: await getAppVersion(),
                chatflowId: dbResponse.id,
                flowGraph: getTelemetryFlowObj(JSON.parse(dbResponse.flowData)?.nodes, JSON.parse(dbResponse.flowData)?.edges)
            },
            orgId
        )

        appServer.metricsProvider?.incrementCounter(
            dbResponse?.type === 'MULTIAGENT' ? FLOWISE_METRIC_COUNTERS.AGENTFLOW_CREATED : FLOWISE_METRIC_COUNTERS.CHATFLOW_CREATED,
            { status: FLOWISE_COUNTER_STATUS.SUCCESS }
        )

        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.saveChatflow - ${getErrorMessage(error)}`
        )
    }
}

const importChatflows = async (
    newChatflows: Partial<ChatFlow>[],
    orgId: string,
    _: string,
    subscriptionId: string,
    queryRunner?: QueryRunner
): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const repository = queryRunner ? queryRunner.manager.getRepository(ChatFlow) : appServer.AppDataSource.getRepository(ChatFlow)

        // step 1 - check whether file chatflows array is zero
        if (newChatflows.length == 0) return

        await checkUsageLimit('flows', subscriptionId, appServer.usageCacheManager, newChatflows.length)

        // step 2 - check whether ids are duplicate in database
        let ids = '('
        let count: number = 0
        const lastCount = newChatflows.length - 1
        newChatflows.forEach((newChatflow) => {
            ids += `'${newChatflow.id}'`
            if (lastCount != count) ids += ','
            if (lastCount == count) ids += ')'
            count += 1
        })

        const selectResponse = await repository.createQueryBuilder('cf').select('cf.id').where(`cf.id IN ${ids}`).getMany()
        const foundIds = selectResponse.map((response) => {
            return response.id
        })

        // step 3 - remove ids that are only duplicate
        const prepChatflows: Partial<ChatFlow>[] = newChatflows.map((newChatflow) => {
            let id: string = ''
            if (newChatflow.id) id = newChatflow.id
            let flowData: string = ''
            if (newChatflow.flowData) flowData = newChatflow.flowData
            if (foundIds.includes(id)) {
                newChatflow.id = undefined
                newChatflow.name += ' (1)'
            }
            newChatflow.flowData = JSON.stringify(JSON.parse(flowData))
            return newChatflow
        })

        // step 4 - transactional insert array of entities
        const insertResponse = await repository.insert(prepChatflows)

        return insertResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.saveChatflows - ${getErrorMessage(error)}`
        )
    }
}

const updateChatflow = async (
    chatflow: ChatFlow,
    updateChatFlow: ChatFlow,
    orgId: string,
    workspaceId: string,
    subscriptionId: string
): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        if (updateChatFlow.flowData && containsBase64File(updateChatFlow)) {
            updateChatFlow.flowData = await updateFlowDataWithFilePaths(
                chatflow.id,
                updateChatFlow.flowData,
                orgId,
                workspaceId,
                subscriptionId,
                appServer.usageCacheManager
            )
        }
        const newDbChatflow = appServer.AppDataSource.getRepository(ChatFlow).merge(chatflow, updateChatFlow)
        await _checkAndUpdateDocumentStoreUsage(newDbChatflow, chatflow.workspaceId)
        const dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).save(newDbChatflow)

        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.updateChatflow - ${getErrorMessage(error)}`
        )
    }
}

// Get specific chatflow via id (PUBLIC endpoint, used when sharing chatbot link)
const getSinglePublicChatflow = async (chatflowId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).findOneBy({
            id: chatflowId
        })
        if (dbResponse && dbResponse.isPublic) {
            return dbResponse
        } else if (dbResponse && !dbResponse.isPublic) {
            throw new InternalFlowiseError(StatusCodes.UNAUTHORIZED, `Unauthorized`)
        }
        throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Chatflow ${chatflowId} not found`)
    } catch (error) {
        if (error instanceof InternalFlowiseError && error.statusCode === StatusCodes.UNAUTHORIZED) {
            throw error
        } else {
            throw new InternalFlowiseError(
                StatusCodes.INTERNAL_SERVER_ERROR,
                `Error: chatflowsService.getSinglePublicChatflow - ${getErrorMessage(error)}`
            )
        }
    }
}

// Get specific chatflow chatbotConfig via id (PUBLIC endpoint, used to retrieve config for embedded chat)
// Safe as public endpoint as chatbotConfig doesn't contain sensitive credential
const getSinglePublicChatbotConfig = async (chatflowId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const dbResponse = await appServer.AppDataSource.getRepository(ChatFlow).findOneBy({
            id: chatflowId
        })
        if (!dbResponse) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Chatflow ${chatflowId} not found`)
        }
        const uploadsConfig = await utilGetUploadsConfig(chatflowId)
        // even if chatbotConfig is not set but uploads are enabled
        // send uploadsConfig to the chatbot
        if (dbResponse.chatbotConfig || uploadsConfig) {
            try {
                const parsedConfig = dbResponse.chatbotConfig ? JSON.parse(dbResponse.chatbotConfig) : {}
                return { ...parsedConfig, uploads: uploadsConfig, flowData: dbResponse.flowData }
            } catch (e) {
                throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error parsing Chatbot Config for Chatflow ${chatflowId}`)
            }
        }
        return 'OK'
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.getSinglePublicChatbotConfig - ${getErrorMessage(error)}`
        )
    }
}

const _checkAndUpdateDocumentStoreUsage = async (chatflow: ChatFlow, workspaceId?: string) => {
    const parsedFlowData: IReactFlowObject = JSON.parse(chatflow.flowData)
    const nodes = parsedFlowData.nodes
    // from the nodes array find if there is a node with name == documentStore)
    const node = nodes.length > 0 && nodes.find((node) => node.data.name === 'documentStore')
    if (!node || !node.data || !node.data.inputs || node.data.inputs['selectedStore'] === undefined) {
        await documentStoreService.updateDocumentStoreUsage(chatflow.id, undefined, workspaceId)
    } else {
        await documentStoreService.updateDocumentStoreUsage(chatflow.id, node.data.inputs['selectedStore'], workspaceId)
    }
}

const checkIfChatflowHasChanged = async (chatflowId: string, lastUpdatedDateTime: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        //**
        const chatflow = await appServer.AppDataSource.getRepository(ChatFlow).findOneBy({
            id: chatflowId
        })
        if (!chatflow) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Chatflow ${chatflowId} not found`)
        }
        // parse the lastUpdatedDateTime as a date and
        //check if the updatedDate is the same as the lastUpdatedDateTime
        return { hasChanged: chatflow.updatedDate.toISOString() !== lastUpdatedDateTime }
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: chatflowsService.checkIfChatflowHasChanged - ${getErrorMessage(error)}`
        )
    }
}

export default {
    checkIfChatflowIsValidForStreaming,
    checkIfChatflowIsValidForUploads,
    deleteChatflow,
    getAllChatflows,
    getAllChatflowsCount,
    getChatflowByApiKey,
    getChatflowById,
    saveChatflow,
    importChatflows,
    updateChatflow,
    getSinglePublicChatflow,
    getSinglePublicChatbotConfig,
    checkIfChatflowHasChanged,
    getAllChatflowsCountByOrganization
}
