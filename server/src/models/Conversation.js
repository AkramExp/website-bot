// models/Conversation.js

const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    session_id: {
        type: String,
        required: true,
        index: true,
    },

    user_id: {
        type: String,
        default: 'anonymous',
    },

    user_query: {
        type: String,
        required: true,
        maxlength: 1000,
    },

    bot_response: {
        type: String,
        required: true,
    },

    retrieved_contexts: [{
        knowledge_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'KnowledgeBase',
        },
        similarity_score: Number,
        question: String,
        answer: String,
    }],

    response_type: {
        type: String,
        enum: ['confident', 'uncertain', 'no_knowledge'],
        required: true,
    },

    model_used: {
        type: String,
        default: 'gpt-4o-mini',
    },

    prompt_tokens: Number,
    completion_tokens: Number,
    total_tokens: Number,

    feedback: {
        rating: {
            type: String,
            enum: ['positive', 'negative', null],
            default: null,
        },
        submitted_at: Date,
        comment: String,
    },

    response_time_ms: Number,

    ip_address: String,
    user_agent: String,

    flagged_as_inappropriate: {
        type: Boolean,
        default: false,
    },

    flagged_reason: String,

    admin_reviewed: {
        type: Boolean,
        default: false,
    },

}, {
    timestamps: true,
});

// Indexes
conversationSchema.index({ session_id: 1, createdAt: -1 });
conversationSchema.index({ user_id: 1, createdAt: -1 });
conversationSchema.index({ 'feedback.rating': 1, createdAt: -1 });
conversationSchema.index({ ip_address: 1, createdAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);