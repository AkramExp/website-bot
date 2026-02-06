import mongoose, { Schema } from 'mongoose';

const knowledgeHistory = new Schema({
    _id: ObjectId,
    original_knowledge_id: ObjectId,  // Points to current version in knowledge_base

    // Snapshot of old version
    question: String,
    answer: String,
    embedding: [Number],
    version: Number,

    // Why it changed
    replaced_at: Date,
    replaced_by: ObjectId,      // Admin who made the change
    replacement_reason: String,

    // Original metadata
    created_at: Date,
    approved_at: Date
})

export const KnowledgeHistory = new mongoose.model("KnowledgeHistory", knowledgeHistory);