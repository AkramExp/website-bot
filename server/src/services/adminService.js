// services/adminService.js

const Suggestion = require('../models/Suggestion');
const KnowledgeBase = require('../models/KnowledgeBase');
const embeddingService = require('./embeddingService');
const logger = require('../utils/logger');

class AdminService {

    /**
     * Get pending suggestions for review
     */
    async getPendingSuggestions(page = 1, limit = 20, priority = null) {
        try {
            const query = { status: 'pending' };

            if (priority) {
                query.priority = priority;
            }

            const suggestions = await Suggestion.find(query)
                .populate('conversation_id', 'user_query bot_response')
                .sort({ priority: -1, createdAt: -1 })
                .limit(limit)
                .skip((page - 1) * limit)
                .lean();

            const total = await Suggestion.countDocuments(query);

            return {
                suggestions,
                pagination: {
                    current_page: page,
                    total_pages: Math.ceil(total / limit),
                    total_items: total,
                    items_per_page: limit,
                },
            };

        } catch (error) {
            logger.error('Failed to fetch suggestions:', error);
            throw error;
        }
    }

    /**
     * Approve a suggestion and create knowledge entry
     */
    async approveSuggestion(suggestionId, adminId, reviewNotes = '') {
        try {
            const suggestion = await Suggestion.findById(suggestionId);

            if (!suggestion) {
                throw new Error('Suggestion not found');
            }

            if (suggestion.status !== 'pending') {
                throw new Error('Suggestion has already been reviewed');
            }

            // Generate embedding for new knowledge
            logger.info('Generating embedding for approved suggestion...');
            const embedding = await embeddingService.generateKnowledgeEmbedding(
                suggestion.user_query,
                suggestion.suggested_answer
            );

            // Create knowledge base entry
            const knowledge = await KnowledgeBase.create({
                question: suggestion.user_query,
                answer: suggestion.suggested_answer,
                embedding,
                status: 'approved',
                source: 'user_suggestion',
                source_id: suggestionId,
                version: 1,
                created_by: adminId,
                approved_by: adminId,
                approved_at: new Date(),
                usage_count: 0,
            });

            // Update suggestion status
            await Suggestion.findByIdAndUpdate(suggestionId, {
                status: 'approved',
                reviewed_by: adminId,
                reviewed_at: new Date(),
                review_notes: reviewNotes,
                created_knowledge_id: knowledge._id,
            });

            logger.info(`Suggestion ${suggestionId} approved and knowledge ${knowledge._id} created`);

            return {
                suggestion,
                knowledge,
            };

        } catch (error) {
            logger.error('Failed to approve suggestion:', error);
            throw error;
        }
    }

    /**
     * Reject a suggestion
     */
    async rejectSuggestion(suggestionId, adminId, reviewNotes = '') {
        try {
            const suggestion = await Suggestion.findByIdAndUpdate(
                suggestionId,
                {
                    status: 'rejected',
                    reviewed_by: adminId,
                    reviewed_at: new Date(),
                    review_notes: reviewNotes,
                },
                { new: true }
            );

            if (!suggestion) {
                throw new Error('Suggestion not found');
            }

            logger.info(`Suggestion ${suggestionId} rejected`);

            return suggestion;

        } catch (error) {
            logger.error('Failed to reject suggestion:', error);
            throw error;
        }
    }

    /**
     * Create new knowledge entry directly
     */
    async createKnowledge(data, adminId) {
        try {
            // Generate embedding
            logger.info('Generating embedding for new knowledge...');
            const embedding = await embeddingService.generateKnowledgeEmbedding(
                data.question,
                data.answer
            );

            // Create knowledge entry
            const knowledge = await KnowledgeBase.create({
                question: data.question,
                answer: data.answer,
                category: data.category,
                keywords: data.keywords || [],
                embedding,
                status: 'approved',
                source: 'admin_seeded',
                version: 1,
                created_by: adminId,
                approved_by: adminId,
                approved_at: new Date(),
                usage_count: 0,
            });

            logger.info(`Knowledge ${knowledge._id} created by admin`);

            return knowledge;

        } catch (error) {
            logger.error('Failed to create knowledge:', error);
            throw error;
        }
    }

    /**
     * Update existing knowledge
     */
    async updateKnowledge(knowledgeId, updates, adminId) {
        try {
            const knowledge = await KnowledgeBase.findById(knowledgeId);

            if (!knowledge) {
                throw new Error('Knowledge not found');
            }

            // Archive old version (optional - for history tracking)
            // await this._archiveKnowledge(knowledge);

            // Regenerate embedding if question or answer changed
            let newEmbedding = knowledge.embedding;
            if (updates.question || updates.answer) {
                const question = updates.question || knowledge.question;
                const answer = updates.answer || knowledge.answer;

                logger.info('Regenerating embedding for updated knowledge...');
                newEmbedding = await embeddingService.generateKnowledgeEmbedding(question, answer);
            }

            // Update knowledge
            const updatedKnowledge = await KnowledgeBase.findByIdAndUpdate(
                knowledgeId,
                {
                    ...updates,
                    embedding: newEmbedding,
                    version: knowledge.version + 1,
                    approved_by: adminId,
                    approved_at: new Date(),
                },
                { new: true }
            );

            logger.info(`Knowledge ${knowledgeId} updated by admin`);

            return updatedKnowledge;

        } catch (error) {
            logger.error('Failed to update knowledge:', error);
            throw error;
        }
    }

    /**
     * Delete (archive) knowledge
     */
    async deleteKnowledge(knowledgeId, adminId) {
        try {
            const knowledge = await KnowledgeBase.findByIdAndUpdate(
                knowledgeId,
                {
                    status: 'archived',
                },
                { new: true }
            );

            if (!knowledge) {
                throw new Error('Knowledge not found');
            }

            logger.info(`Knowledge ${knowledgeId} archived by admin ${adminId}`);

            return knowledge;

        } catch (error) {
            logger.error('Failed to delete knowledge:', error);
            throw error;
        }
    }

    /**
     * Get analytics data
     */
    async getAnalytics(startDate, endDate) {
        try {
            const Conversation = require('../models/Conversation');

            const analytics = await Conversation.aggregate([
                {
                    $match: {
                        createdAt: {
                            $gte: new Date(startDate),
                            $lte: new Date(endDate),
                        },
                    },
                },
                {
                    $group: {
                        _id: null,
                        total_conversations: { $sum: 1 },
                        avg_response_time: { $avg: '$response_time_ms' },
                        confident_responses: {
                            $sum: { $cond: [{ $eq: ['$response_type', 'confident'] }, 1, 0] },
                        },
                        uncertain_responses: {
                            $sum: { $cond: [{ $eq: ['$response_type', 'uncertain'] }, 1, 0] },
                        },
                        no_knowledge_responses: {
                            $sum: { $cond: [{ $eq: ['$response_type', 'no_knowledge'] }, 1, 0] },
                        },
                        positive_feedback: {
                            $sum: { $cond: [{ $eq: ['$feedback.rating', 'positive'] }, 1, 0] },
                        },
                        negative_feedback: {
                            $sum: { $cond: [{ $eq: ['$feedback.rating', 'negative'] }, 1, 0] },
                        },
                        total_tokens_used: { $sum: '$total_tokens' },
                    },
                },
            ]);

            return analytics[0] || {};

        } catch (error) {
            logger.error('Failed to fetch analytics:', error);
            throw error;
        }
    }

}

module.exports = new AdminService();