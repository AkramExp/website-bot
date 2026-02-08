// models/KnowledgeBase.js (Updated for Gemini embeddings)

const mongoose = require('mongoose');

const knowledgeBaseSchema = new mongoose.Schema({
    question: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 500,
    },

    answer: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 5000,
    },

    category: {
        type: String,
        trim: true,
        lowercase: true,
    },

    // IMPORTANT: 768 dimensions for Gemini embeddings
    embedding: {
        type: [Number],
        required: true,
        validate: {
            validator: function (v) {
                return Array.isArray(v) && v.length === 3072; // Changed to 3072
            },
            message: 'Embedding must be a 3072-dimensional array'
        },
    },

    status: {
        type: String,
        enum: ['approved', 'archived'],
        default: 'approved',
        required: true,
    },

    version: {
        type: Number,
        default: 1,
    },

    source: {
        type: String,
        enum: ['admin_seeded', 'user_suggestion', 'support_ticket', 'other'],
        default: 'admin_seeded',
    },

    source_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Suggestion',
    },

    created_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AdminUser',
    },

    approved_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AdminUser',
    },

    last_used_at: {
        type: Date,
    },

    usage_count: {
        type: Number,
        default: 0,
    },

    keywords: [{
        type: String,
        trim: true,
        lowercase: true,
    }],

}, {
    timestamps: true,
});

// Indexes
knowledgeBaseSchema.index({ status: 1, category: 1 });
knowledgeBaseSchema.index({ usage_count: -1 });
knowledgeBaseSchema.index({ createdAt: -1 });

module.exports = mongoose.model('KnowledgeBase', knowledgeBaseSchema);