// ==============================|| MOCK BACKEND FOR THINK OS UI ||============================== //
// This is a simple mock server to get your beautiful THINK OS UI working
// Run this with: node mock-backend.js

const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

// Enable CORS for your frontend
app.use(cors({
    origin: 'http://localhost:8080',
    credentials: true
}));

// Parse JSON bodies
app.use(express.json());

// Mock data responses
const mockResponses = {
    '/api/v1/settings': {
        success: true,
        data: {
            appTitle: 'Think OS — Powered by Flowise',
            version: '3.0.4',
            environment: 'development',
            PLATFORM_TYPE: 'open-source',
            features: {
                chatflows: true,
                agentflows: true,
                vectorStores: true,
                documentStores: true,
                credentials: true
            }
        }
    },
    '/api/v1/auth/resolve': {
        success: true,
        data: {
            redirectUrl: '/chatflows',
            user: {
                id: 'mock-user-123',
                name: 'Think OS User',
                email: 'user@thinkos.dev',
                role: 'admin',
                workspace: 'Think OS Workspace',
                activeWorkspaceId: 'mock-workspace-123',
                assignedWorkspaces: [
                    {
                        id: 'mock-workspace-123',
                        name: 'Think OS Workspace'
                    }
                ]
            },
            isAuthenticated: true,
            permissions: ['chatflows:view', 'agentflows:view', 'credentials:view', 'tools:view'],
            features: {
                chatflows: true,
                agentflows: true,
                vectorStores: true,
                documentStores: true,
                credentials: true,
                tools: true
            },
            isGlobal: true
        }
    },
    '/api/v1/ping': {
        success: true,
        message: 'Think OS Backend is running!',
        timestamp: new Date().toISOString()
    },
    '/api/v1/chatflows': {
        success: true,
        data: [],
        total: 0
    }
};

// Generic API endpoint handler
app.all('/api/v1/*', (req, res) => {
    const path = req.path;
    
    // Check if we have a specific mock response
    if (mockResponses[path]) {
        return res.json(mockResponses[path]);
    }
    
    // Generic response for other API calls
    res.json({
        success: true,
        message: `Mock response for ${path}`,
        method: req.method,
        timestamp: new Date().toISOString()
    });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'Think OS Mock Backend' });
});

// Start server
app.listen(PORT, () => {
    console.log('🚀 Think OS Mock Backend running on http://localhost:3000');
    console.log('✨ Your beautiful THINK OS UI should now work!');
    console.log('📱 Frontend: http://localhost:8080');
    console.log('🔧 Backend: http://localhost:3000');
});

module.exports = app;
