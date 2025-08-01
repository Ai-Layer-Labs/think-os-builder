import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import { useDispatch } from 'react-redux'
import { Button, TextField, Typography, Box, Stack } from '@mui/material'
import { IconX } from '@tabler/icons-react'
import { StyledButton } from '@/ui-component/button/StyledButton'

// API
import chatflowsApi from '@/api/chatflows'

// store
import { enqueueSnackbar as enqueueSnackbarAction, closeSnackbar as closeSnackbarAction, SET_CHATFLOW } from '@/store/actions'

const GeneralSettings = ({ dialogProps }) => {
    const dispatch = useDispatch()
    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [chatflowDescription, setChatflowDescription] = useState('')

    useEffect(() => {
        if (dialogProps.chatflow) {
            // Get current description from category field
            setChatflowDescription(dialogProps.chatflow.category || '')
        }
    }, [dialogProps])

    const extractDescriptionFromFlow = () => {
        try {
            if (!dialogProps.chatflow?.flowData) return ''

            const flowData =
                typeof dialogProps.chatflow.flowData === 'string'
                    ? JSON.parse(dialogProps.chatflow.flowData)
                    : dialogProps.chatflow.flowData

            const nodes = flowData.nodes || []

            // Look for system prompts in LLM or prompt nodes
            const promptNodes = nodes.filter(
                (node) =>
                    node.data?.name?.toLowerCase().includes('llm') ||
                    node.data?.name?.toLowerCase().includes('prompt') ||
                    node.data?.name?.toLowerCase().includes('chat') ||
                    node.data?.category?.includes('Chat Models') ||
                    node.data?.category?.includes('Prompts') ||
                    node.data?.type?.toLowerCase().includes('prompt')
            )

            for (const node of promptNodes) {
                if (node.data?.inputs?.systemMessage) {
                    const message = node.data.inputs.systemMessage
                    if (typeof message === 'string' && message.trim().length > 0) {
                        const cleaned = message.trim()
                        return cleaned.length > 150 ? cleaned.substring(0, 150) + '...' : cleaned
                    }
                }

                if (node.data?.inputs?.prompt) {
                    const prompt = node.data.inputs.prompt
                    if (typeof prompt === 'string' && prompt.trim().length > 0) {
                        const cleaned = prompt.trim()
                        return cleaned.length > 150 ? cleaned.substring(0, 150) + '...' : cleaned
                    }
                }
            }
        } catch (error) {
            console.warn('Could not extract description from flow:', error)
        }

        return ''
    }

    const handleAutoExtract = () => {
        const extractedDescription = extractDescriptionFromFlow()
        if (extractedDescription) {
            setChatflowDescription(extractedDescription)
        } else {
            enqueueSnackbar({
                message: 'No system prompt found to extract description from',
                options: {
                    key: new Date().getTime() + Math.random(),
                    variant: 'warning'
                }
            })
        }
    }

    const onSave = async () => {
        try {
            const updateBody = {
                category: chatflowDescription.trim() // Store description in category field
            }

            const saveResp = await chatflowsApi.updateChatflow(dialogProps.chatflow.id, updateBody)

            if (saveResp.data) {
                enqueueSnackbar({
                    message: 'Think OS Description Saved',
                    options: {
                        key: new Date().getTime() + Math.random(),
                        variant: 'success',
                        action: (key) => (
                            <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                                <IconX />
                            </Button>
                        )
                    }
                })
                dispatch({ type: SET_CHATFLOW, chatflow: saveResp.data })
            }
        } catch (error) {
            enqueueSnackbar({
                message: `Failed to save description: ${
                    typeof error.response.data === 'object' ? error.response.data.message : error.response.data
                }`,
                options: {
                    key: new Date().getTime() + Math.random(),
                    variant: 'error',
                    persist: true,
                    action: (key) => (
                        <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                            <IconX />
                        </Button>
                    )
                }
            })
        }
    }

    return (
        <Box sx={{ p: 2 }}>
            <Stack spacing={3}>
                <Box>
                    <Typography variant='h6' gutterBottom>
                        General Settings
                    </Typography>
                    <Typography variant='body2' color='text.secondary' gutterBottom>
                        Configure general properties for this chatflow.
                    </Typography>
                </Box>

                <Box>
                    <Typography variant='h6' gutterBottom>
                        Think OS Description
                    </Typography>
                    <Typography variant='body2' color='text.secondary' gutterBottom>
                        This description helps Think OS (your CrewAI fork) understand what this chatflow does and when to use it as a tool.
                    </Typography>

                    <TextField
                        fullWidth
                        multiline
                        rows={4}
                        value={chatflowDescription}
                        onChange={(e) => setChatflowDescription(e.target.value)}
                        placeholder='e.g., Weather assistant that provides current conditions and forecasts for any location worldwide'
                        variant='outlined'
                        sx={{ mt: 1 }}
                    />

                    <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                        <Button variant='outlined' size='small' onClick={handleAutoExtract}>
                            Auto-extract from System Prompt
                        </Button>
                        <StyledButton variant='contained' onClick={onSave} disabled={!chatflowDescription.trim()}>
                            Save Description
                        </StyledButton>
                    </Box>
                </Box>
            </Stack>
        </Box>
    )
}

GeneralSettings.propTypes = {
    dialogProps: PropTypes.object
}

export default GeneralSettings
