// middleware/validation.js

const Joi = require('joi');
const mongoSanitize = require('express-mongo-sanitize');

// Sanitize inputs to prevent NoSQL injection
const sanitize = mongoSanitize({
    replaceWith: '_',
});

// Validate request body against Joi schema
const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const errors = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message,
            }));

            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors,
            });
        }

        next();
    };
};

module.exports = { sanitize, validate };