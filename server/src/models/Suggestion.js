// models/Suggestion.js

const mongoose = require('mongoose');

const suggestionSchema = new mongoose.Schema({
    conversation_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conversation',
        required: true,
    },

    user_query: {
        type: String,
        required: true,
    },

    bot_response: {
        type: String,
        required: true,
    },

    suggested_answer: {
        type: String,
        required: true,
        maxlength: 5000,
    },

    suggestion_type: {
        type: String,
        enum: ['correction', 'addition', 'clarification'],
        default: 'correction',
    },

    submitted_by: {
        type: String,
        default: 'anonymous',
    },

    contact_email: {
        type: String,
        trim: true,
        lowercase: true,
    },

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'merged'],
        default: 'pending',
    },

    reviewed_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AdminUser',
    },

    reviewed_at: Date,

    review_notes: String,

    created_knowledge_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'KnowledgeBase',
    },

    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium',
    },

    upvotes: {
        type: Number,
        default: 0,
    },

}, {
    timestamps: true,
});

// Indexes
suggestionSchema.index({ status: 1, createdAt: -1 });
suggestionSchema.index({ status: 1, priority: -1 });
suggestionSchema.index({ conversation_id: 1 });

module.exports = mongoose.model('Suggestion', suggestionSchema);