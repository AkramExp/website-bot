// utils/validators.js

const Joi = require('joi');

const chatValidator = Joi.object({
    query: Joi.string()
        .trim()
        .min(3)
        .max(500)
        .required()
        .messages({
            'string.empty': 'Query cannot be empty',
            'string.min': 'Query must be at least 3 characters',
            'string.max': 'Query cannot exceed 500 characters',
        }),

    session_id: Joi.string()
        .uuid()
        .optional(),

    user_id: Joi.string()
        .max(100)
        .optional(),
});

const feedbackValidator = Joi.object({
    conversation_id: Joi.string()
        .required(),

    rating: Joi.string()
        .valid('positive', 'negative')
        .required(),

    comment: Joi.string()
        .max(1000)
        .optional()
        .allow(''),
});

const suggestionValidator = Joi.object({
    conversation_id: Joi.string()
        .required(),

    suggested_answer: Joi.string()
        .trim()
        .min(10)
        .max(5000)
        .required(),

    contact_email: Joi.string()
        .email()
        .optional()
        .allow(''),
});

const adminLoginValidator = Joi.object({
    email: Joi.string()
        .email()
        .required(),

    password: Joi.string()
        .min(8)
        .required(),
});

const knowledgeValidator = Joi.object({
    question: Joi.string()
        .trim()
        .min(10)
        .max(500)
        .required(),

    answer: Joi.string()
        .trim()
        .min(10)
        .max(5000)
        .required(),

    category: Joi.string()
        .trim()
        .max(50)
        .optional(),

    keywords: Joi.array()
        .items(Joi.string().max(50))
        .optional(),
});

module.exports = {
    chatValidator,
    feedbackValidator,
    suggestionValidator,
    adminLoginValidator,
    knowledgeValidator,
};