// middleware/auth.js

const jwt = require('jsonwebtoken');
const AdminUser = require('../models/AdminUser');
const logger = require('../utils/logger');

// Verify JWT token
const protect = async (req, res, next) => {
    try {
        let token;

        // Check for token in Authorization header
        if (req.headers.authorization?.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                error: 'Not authorized to access this route',
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get user from token
        req.admin = await AdminUser.findById(decoded.id).select('-password_hash');

        if (!req.admin || !req.admin.is_active) {
            return res.status(401).json({
                success: false,
                error: 'Admin user not found or inactive',
            });
        }

        next();

    } catch (error) {
        logger.error('Auth middleware error:', error);
        return res.status(401).json({
            success: false,
            error: 'Not authorized to access this route',
        });
    }
};

// Check for specific permissions
const authorize = (...permissions) => {
    return (req, res, next) => {
        if (!req.admin) {
            return res.status(401).json({
                success: false,
                error: 'Not authorized',
            });
        }

        // Super admin has all permissions
        if (req.admin.role === 'super_admin') {
            return next();
        }

        // Check if admin has required permission
        const hasPermission = permissions.some(perm =>
            req.admin.permissions.includes(perm)
        );

        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                error: `Admin role '${req.admin.role}' is not authorized for this action`,
            });
        }

        next();
    };
};

module.exports = { protect, authorize };