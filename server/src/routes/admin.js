// routes/admin.js

const express = require('express');
const router = express.Router();
const adminService = require('../services/adminService');
const AdminUser = require('../models/AdminUser');
const KnowledgeBase = require('../models/KnowledgeBase');
const { protect, authorize } = require('../middleware/auth');
const { adminLimiter } = require('../middleware/rateLimit');
const { validate } = require('../middleware/validation');
const { adminLoginValidator, knowledgeValidator } = require('../utils/validators');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

/**
 * POST /api/admin/login
 * Admin authentication
 */
router.post('/login', adminLimiter, validate(adminLoginValidator), async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find admin user
        const admin = await AdminUser.findOne({ email });

        if (!admin || !admin.is_active) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
            });
        }

        // Check password
        const isMatch = await admin.comparePassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
            });
        }

        // Update last login
        admin.last_login_at = new Date();
        await admin.save();

        // Generate JWT
        const token = jwt.sign(
            { id: admin._id, email: admin.email, role: admin.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE }
        );

        logger.info(`Admin login: ${email}`);

        res.json({
            success: true,
            data: {
                token,
                admin: {
                    id: admin._id,
                    email: admin.email,
                    name: admin.name,
                    role: admin.role,
                    permissions: admin.permissions,
                },
            },
        });

    } catch (error) {
        logger.error('Admin login error:', error);
        res.status(500).json({
            success: false,
            error: 'Login failed',
        });
    }
});

/**
 * GET /api/admin/suggestions
 * Get pending suggestions
 */
router.get('/suggestions', protect, authorize('review_suggestions'), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const priority = req.query.priority || null;

        const result = await adminService.getPendingSuggestions(page, limit, priority);

        res.json({
            success: true,
            data: result,
        });

    } catch (error) {
        logger.error('Failed to fetch suggestions:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch suggestions',
        });
    }
});

/**
 * POST /api/admin/suggestions/:id/approve
 * Approve a suggestion
 */
router.post('/suggestions/:id/approve', protect, authorize('approve_knowledge'), async (req, res) => {
    try {
        const { id } = req.params;
        const { review_notes } = req.body;

        const result = await adminService.approveSuggestion(id, req.admin._id, review_notes);

        res.json({
            success: true,
            message: 'Suggestion approved and knowledge created',
            data: result,
        });

    } catch (error) {
        logger.error('Failed to approve suggestion:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to approve suggestion',
        });
    }
});

/**
 * POST /api/admin/suggestions/:id/reject
 * Reject a suggestion
 */
router.post('/suggestions/:id/reject', protect, authorize('review_suggestions'), async (req, res) => {
    try {
        const { id } = req.params;
        const { review_notes } = req.body;

        const result = await adminService.rejectSuggestion(id, req.admin._id, review_notes);

        res.json({
            success: true,
            message: 'Suggestion rejected',
            data: result,
        });

    } catch (error) {
        logger.error('Failed to reject suggestion:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to reject suggestion',
        });
    }
});

/**
 * GET /api/admin/knowledge
 * List all knowledge entries
 */
router.get('/knowledge', protect, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const category = req.query.category;

        const query = { status: 'approved' };
        if (category) {
            query.category = category;
        }

        const knowledge = await KnowledgeBase.find(query)
            .sort({ usage_count: -1 })
            .limit(limit)
            .skip((page - 1) * limit)
            .select('-embedding')  // Don't send embeddings (large)
            .lean();

        const total = await KnowledgeBase.countDocuments(query);

        res.json({
            success: true,
            data: {
                knowledge,
                pagination: {
                    current_page: page,
                    total_pages: Math.ceil(total / limit),
                    total_items: total,
                },
            },
        });

    } catch (error) {
        logger.error('Failed to fetch knowledge:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch knowledge',
        });
    }
});

/**
 * POST /api/admin/knowledge
 * Create new knowledge entry
 */
router.post('/knowledge', protect, authorize('approve_knowledge'), validate(knowledgeValidator), async (req, res) => {
    try {
        const knowledge = await adminService.createKnowledge(req.body, req.admin._id);

        res.status(201).json({
            success: true,
            message: 'Knowledge created successfully',
            data: knowledge,
        });

    } catch (error) {
        logger.error('Failed to create knowledge:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create knowledge',
        });
    }
});

/**
 * PUT /api/admin/knowledge/:id
 * Update knowledge entry
 */
router.put('/knowledge/:id', protect, authorize('approve_knowledge'), async (req, res) => {
    try {
        const { id } = req.params;

        const knowledge = await adminService.updateKnowledge(id, req.body, req.admin._id);

        res.json({
            success: true,
            message: 'Knowledge updated successfully',
            data: knowledge,
        });

    } catch (error) {
        logger.error('Failed to update knowledge:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to update knowledge',
        });
    }
});

/**
 * DELETE /api/admin/knowledge/:id
 * Archive knowledge entry
 */
router.delete('/knowledge/:id', protect, authorize('delete_knowledge'), async (req, res) => {
    try {
        const { id } = req.params;

        const knowledge = await adminService.deleteKnowledge(id, req.admin._id);

        res.json({
            success: true,
            message: 'Knowledge archived successfully',
            data: knowledge,
        });

    } catch (error) {
        logger.error('Failed to delete knowledge:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete knowledge',
        });
    }
});

/**
 * GET /api/admin/analytics
 * Get analytics dashboard data
 */
router.get('/analytics', protect, authorize('view_analytics'), async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const endDate = req.query.end_date || new Date();

        const analytics = await adminService.getAnalytics(startDate, endDate);

        res.json({
            success: true,
            data: analytics,
        });

    } catch (error) {
        logger.error('Failed to fetch analytics:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch analytics',
        });
    }
});

module.exports = router;