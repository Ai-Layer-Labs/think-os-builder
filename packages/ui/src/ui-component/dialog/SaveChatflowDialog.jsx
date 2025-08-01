import { createPortal } from 'react-dom'
import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'

import { Button, Dialog, DialogActions, DialogContent, OutlinedInput, DialogTitle, Typography, Box } from '@mui/material'
import { StyledButton } from '@/ui-component/button/StyledButton'

const SaveChatflowDialog = ({ show, dialogProps, onCancel, onConfirm }) => {
    const portalElement = document.getElementById('portal')

    const [chatflowName, setChatflowName] = useState('')
    const [chatflowDescription, setChatflowDescription] = useState('')
    const [isReadyToSave, setIsReadyToSave] = useState(false)

    // Auto-extract description from system prompts when dialog opens
    useEffect(() => {
        if (show && dialogProps.flowData) {
            const extractedDescription = extractDescriptionFromFlow(dialogProps.flowData)
            setChatflowDescription(extractedDescription)
        } else if (show) {
            setChatflowDescription('')
        }
    }, [show, dialogProps.flowData])

    useEffect(() => {
        if (chatflowName) setIsReadyToSave(true)
        else setIsReadyToSave(false)
    }, [chatflowName])

    const extractDescriptionFromFlow = (flowData) => {
        try {
            if (typeof flowData === 'string') {
                flowData = JSON.parse(flowData)
            }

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
                        // Clean up the message and truncate if needed
                        const cleaned = message.trim()
                        return cleaned.length > 150 ? cleaned.substring(0, 150) + '...' : cleaned
                    }
                }

                // Also check for other prompt-related fields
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

    const handleConfirm = () => {
        onConfirm({
            name: chatflowName,
            description: chatflowDescription
        })
    }

    const handleKeyDown = (e) => {
        if (isReadyToSave && e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleConfirm()
        }
    }

    const component = show ? (
        <Dialog
            open={show}
            fullWidth
            maxWidth='sm'
            onClose={onCancel}
            aria-labelledby='alert-dialog-title'
            aria-describedby='alert-dialog-description'
            disableRestoreFocus // needed due to StrictMode
        >
            <DialogTitle sx={{ fontSize: '1rem' }} id='alert-dialog-title'>
                {dialogProps.title}
            </DialogTitle>
            <DialogContent>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                    <Box>
                        <Typography variant='body2' sx={{ mb: 1, fontWeight: 500 }}>
                            Name *
                        </Typography>
                        <OutlinedInput
                            // eslint-disable-next-line jsx-a11y/no-autofocus
                            autoFocus
                            id='chatflow-name'
                            type='text'
                            fullWidth
                            placeholder='My New Chatflow'
                            value={chatflowName}
                            onChange={(e) => setChatflowName(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                    </Box>

                    <Box>
                        <Typography variant='body2' sx={{ mb: 1, fontWeight: 500 }}>
                            Description for Think OS
                        </Typography>
                        <Typography variant='caption' sx={{ mb: 1, display: 'block', color: 'text.secondary' }}>
                            Describe what this chatflow does. This helps Think OS understand when to use it as a tool.
                            {chatflowDescription && ' (Auto-extracted from your system prompt)'}
                        </Typography>
                        <OutlinedInput
                            id='chatflow-description'
                            type='text'
                            fullWidth
                            multiline
                            rows={3}
                            placeholder='e.g., Weather assistant that provides current conditions and forecasts for any location worldwide'
                            value={chatflowDescription}
                            onChange={(e) => setChatflowDescription(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                    </Box>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onCancel}>{dialogProps.cancelButtonName}</Button>
                <StyledButton disabled={!isReadyToSave} variant='contained' onClick={handleConfirm}>
                    {dialogProps.confirmButtonName}
                </StyledButton>
            </DialogActions>
        </Dialog>
    ) : null

    return createPortal(component, portalElement)
}

SaveChatflowDialog.propTypes = {
    show: PropTypes.bool,
    dialogProps: PropTypes.object,
    onCancel: PropTypes.func,
    onConfirm: PropTypes.func
}

export default SaveChatflowDialog
