// routes/chat.js

const express = require('express');
const router = express.Router();
const chatService = require('../services/chatService');
const { chatLimiter } = require('../middleware/rateLimit');
const { validate } = require('../middleware/validation');
const { chatValidator } = require('../utils/validators');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');
const { chatIPLimiter, chatSessionLimiter } = require('../middleware/advancedRateLimit');
const { blockMaliciousIPs } = require('../middleware/ipFilter');
const { validateChatQuery } = require('../middleware/advancedValidation');
const { detectSessionHijacking } = require('../middleware/sessionSecurity');
const { detectAbuse } = require('../middleware/abuseDetection');

/**
 * POST /api/chat
 * Main chat endpoint with full security stack
 */
router.post('/',
    blockMaliciousIPs,           // Layer 1: Block known bad IPs
    chatIPLimiter,               // Layer 2: Rate limit by IP
    chatSessionLimiter,          // Layer 3: Rate limit by session
    validateChatQuery,           // Layer 4: Input validation
    detectSessionHijacking,      // Layer 5: Session security
    detectAbuse,                 // Layer 6: Behavioral analysis
    async (req, res) => {
        try {
            const { query, session_id, user_id } = req.body;

            // Generate session ID if not provided
            const sessionId = session_id || uuidv4();

            // Get client info
            const ipAddress = req.ip;
            const userAgent = req.get('user-agent');

            // Process chat
            const result = await chatService.processChat(
                query,
                sessionId,
                user_id,
                ipAddress,
                userAgent
            );

            // Include session_id in response
            if (result.success) {
                result.data.session_id = sessionId;
            }

            res.json(result);

        } catch (error) {
            logger.error('Chat endpoint error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to process your request. Please try again.',
            });
        }
    }
);

/**
 * GET /api/chat/history/:session_id
 * Get conversation history for a session
 */
router.get('/history/:session_id', async (req, res) => {
    try {
        const { session_id } = req.params;
        const limit = parseInt(req.query.limit) || 10;

        const history = await chatService.getConversationHistory(session_id, limit);

        res.json({
            success: true,
            data: {
                session_id,
                conversations: history,
            },
        });

    } catch (error) {
        logger.error('History fetch error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch conversation history',
        });
    }
});

/**
 * POST /api/chat/healthcheck
 * Simple endpoint to check if service is running
 */
router.get('/healthcheck', (req, res) => {
    res.json({
        success: true,
        message: 'Chat service is running',
        timestamp: new Date().toISOString(),
    });
});

module.exports = router;