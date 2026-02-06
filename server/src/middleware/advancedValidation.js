// middleware/advancedValidation.js

const validator = require('validator');
const logger = require('../utils/logger');

class AdvancedInputValidator {

    /**
     * Validate and sanitize chat query
     */
    validateChatQuery(req, res, next) {
        const { query, session_id, user_id } = req.body;

        // Check 1: Query exists and is string
        if (!query || typeof query !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'Query must be a non-empty string',
            });
        }

        // Check 2: Query length
        if (query.length < 3) {
            return res.status(400).json({
                success: false,
                error: 'Query must be at least 3 characters',
            });
        }

        if (query.length > 500) {
            return res.status(400).json({
                success: false,
                error: 'Query must not exceed 500 characters',
            });
        }

        // Check 3: Not all whitespace
        if (query.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Query cannot be only whitespace',
            });
        }

        // Check 4: Not spam (repeated characters)
        if (this._isSpam(query)) {
            logger.warn('Spam query detected', { query, ip: req.ip });
            return res.status(400).json({
                success: false,
                error: 'Invalid query format',
            });
        }

        // Check 5: Session ID format (if provided)
        if (session_id && !validator.isUUID(session_id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid session ID format',
            });
        }

        // Check 6: User ID sanitization
        if (user_id && (typeof user_id !== 'string' || user_id.length > 100)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid user ID',
            });
        }

        // Check 7: Detect SQL injection patterns (paranoid mode)
        if (this._containsSQLInjection(query)) {
            logger.warn('Possible SQL injection attempt', { query, ip: req.ip });
            return res.status(400).json({
                success: false,
                error: 'Invalid characters in query',
            });
        }

        // Check 8: Detect XSS attempts
        if (this._containsXSS(query)) {
            logger.warn('Possible XSS attempt', { query, ip: req.ip });
            return res.status(400).json({
                success: false,
                error: 'Invalid characters in query',
            });
        }

        // Sanitize and continue
        req.body.query = validator.escape(query.trim());
        next();
    }

    /**
     * Detect spam patterns
     */
    _isSpam(text) {
        // Repeated character spam (e.g., "aaaaaaaaaa")
        if (/(.)\1{10,}/.test(text)) return true;

        // Repeated word spam (e.g., "test test test test")
        const words = text.toLowerCase().split(/\s+/);
        const uniqueWords = new Set(words);
        if (words.length > 5 && uniqueWords.size / words.length < 0.3) {
            return true;
        }

        // All caps (likely spam or abuse)
        if (text.length > 20 && text === text.toUpperCase()) {
            return true;
        }

        return false;
    }

    /**
     * Detect SQL injection patterns
     */
    _containsSQLInjection(text) {
        const sqlPatterns = [
            /(\bor\b|\band\b)\s+[\w'"]+=[\w'"]+/i,
            /union\s+select/i,
            /drop\s+table/i,
            /;\s*drop\s+/i,
            /--\s*$/,
            /\/\*.*\*\//,
        ];

        return sqlPatterns.some(pattern => pattern.test(text));
    }

    /**
     * Detect XSS patterns
     */
    _containsXSS(text) {
        const xssPatterns = [
            /<script\b/i,
            /javascript:/i,
            /on\w+\s*=/i,
            /<iframe/i,
            /<object/i,
            /<embed/i,
        ];

        return xssPatterns.some(pattern => pattern.test(text));
    }

    /**
     * Validate feedback submission
     */
    validateFeedback(req, res, next) {
        const { conversation_id, rating, comment } = req.body;

        // Validate conversation ID (MongoDB ObjectId)
        if (!conversation_id || !validator.isMongoId(conversation_id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid conversation ID',
            });
        }

        // Validate rating
        if (!rating || !['positive', 'negative'].includes(rating)) {
            return res.status(400).json({
                success: false,
                error: 'Rating must be either "positive" or "negative"',
            });
        }

        // Validate comment (optional)
        if (comment) {
            if (typeof comment !== 'string' || comment.length > 1000) {
                return res.status(400).json({
                    success: false,
                    error: 'Comment must be a string under 1000 characters',
                });
            }

            req.body.comment = validator.escape(comment.trim());
        }

        next();
    }

    /**
     * Validate suggestion submission
     */
    validateSuggestion(req, res, next) {
        const { conversation_id, suggested_answer, contact_email } = req.body;

        // Validate conversation ID
        if (!conversation_id || !validator.isMongoId(conversation_id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid conversation ID',
            });
        }

        // Validate suggested answer
        if (!suggested_answer || typeof suggested_answer !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'Suggested answer is required',
            });
        }

        if (suggested_answer.length < 10 || suggested_answer.length > 5000) {
            return res.status(400).json({
                success: false,
                error: 'Suggested answer must be between 10 and 5000 characters',
            });
        }

        // Validate email (optional)
        if (contact_email) {
            if (!validator.isEmail(contact_email)) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid email format',
                });
            }

            req.body.contact_email = validator.normalizeEmail(contact_email);
        }

        req.body.suggested_answer = validator.escape(suggested_answer.trim());
        next();
    }

}

const advancedValidator = new AdvancedInputValidator();

module.exports = {
    validateChatQuery: advancedValidator.validateChatQuery.bind(advancedValidator),
    validateFeedback: advancedValidator.validateFeedback.bind(advancedValidator),
    validateSuggestion: advancedValidator.validateSuggestion.bind(advancedValidator),
};