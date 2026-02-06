// routes/feedback.js

const express = require('express');
const router = express.Router();
const Conversation = require('../models/Conversation');
const Suggestion = require('../models/Suggestion');
const { validate } = require('../middleware/validation');
const { feedbackValidator, suggestionValidator } = require('../utils/validators');
const { apiLimiter } = require('../middleware/rateLimit');
const logger = require('../utils/logger');

/**
 * POST /api/feedback/rating
 * Submit thumbs up/down for a conversation
 */
router.post('/rating', apiLimiter, validate(feedbackValidator), async (req, res) => {
    try {
        const { conversation_id, rating, comment } = req.body;

        // Find and update conversation
        const conversation = await Conversation.findByIdAndUpdate(
            conversation_id,
            {
                'feedback.rating': rating,
                'feedback.submitted_at': new Date(),
                'feedback.comment': comment || '',
            },
            { new: true }
        );

        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversation not found',
            });
        }

        logger.info(`Feedback received: ${rating} for conversation ${conversation_id}`);

        res.json({
            success: true,
            message: 'Thank you for your feedback!',
        });

    } catch (error) {
        logger.error('Feedback submission error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit feedback',
        });
    }
});

/**
 * POST /api/feedback/suggest
 * Submit a better answer suggestion
 */
router.post('/suggest', apiLimiter, validate(suggestionValidator), async (req, res) => {
    try {
        const { conversation_id, suggested_answer, contact_email } = req.body;

        // Verify conversation exists
        const conversation = await Conversation.findById(conversation_id);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversation not found',
            });
        }

        // Create suggestion
        const suggestion = await Suggestion.create({
            conversation_id,
            user_query: conversation.user_query,
            bot_response: conversation.bot_response,
            suggested_answer,
            contact_email: contact_email || null,
            submitted_by: conversation.user_id,
            status: 'pending',
            priority: 'medium',
        });

        logger.info(`New suggestion created: ${suggestion._id}`);

        // Mark conversation as having negative feedback
        await Conversation.findByIdAndUpdate(conversation_id, {
            'feedback.rating': 'negative',
            'feedback.submitted_at': new Date(),
        });

        res.json({
            success: true,
            message: 'Thank you for helping us improve! Your suggestion will be reviewed by our team.',
            data: {
                suggestion_id: suggestion._id,
            },
        });

    } catch (error) {
        logger.error('Suggestion submission error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit suggestion',
        });
    }
});

/**
 * GET /api/feedback/stats
 * Get feedback statistics (public endpoint for transparency)
 */
router.get('/stats', async (req, res) => {
    try {
        const stats = await Conversation.aggregate([
            {
                $group: {
                    _id: '$feedback.rating',
                    count: { $sum: 1 },
                },
            },
        ]);

        const totalConversations = await Conversation.countDocuments();
        const pendingSuggestions = await Suggestion.countDocuments({ status: 'pending' });

        res.json({
            success: true,
            data: {
                total_conversations: totalConversations,
                feedback_breakdown: stats,
                pending_suggestions: pendingSuggestions,
            },
        });

    } catch (error) {
        logger.error('Stats fetch error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics',
        });
    }
});

module.exports = router;