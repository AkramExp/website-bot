// services/vectorSearchService.js

const KnowledgeBase = require('../models/KnowledgeBase.js');
const embeddingService = require('./embeddingService.js');

class VectorSearchService {

    /**
     * Search for similar knowledge entries
     * @param {string} queryText - User's question
     * @param {number} limit - Max results to return (default: 3)
     * @param {number} minScore - Minimum similarity score (0-1, default: 0.7)
     * @returns {Promise<Array>} - Array of {doc, score}
     */
    async searchSimilar(queryText, limit = 3, minScore = 0.7) {
        try {
            // Step 1: Generate embedding for query
            console.log("this is runninggg")
            const queryEmbedding = await embeddingService.generateEmbedding(queryText);


            // Step 2: Execute vector search using MongoDB aggregation
            const results = await KnowledgeBase.aggregate([
                {
                    $vectorSearch: {
                        index: 'vector_index',          // Must match index name in Atlas
                        path: 'embedding',               // Field containing vectors
                        queryVector: queryEmbedding,     // Query embedding
                        numCandidates: 100,              // Number of candidates to consider
                        limit: limit,                    // Top K results to return
                        filter: {
                            status: 'approved'             // Only search approved knowledge
                        }
                    }
                },
                {
                    $project: {
                        _id: 1,
                        question: 1,
                        answer: 1,
                        category: 1,
                        score: { $meta: 'vectorSearchScore' }  // Similarity score
                    }
                }
            ]);

            // Step 3: Filter by minimum score threshold
            const filteredResults = results.filter(result => result.score >= minScore);

            // Step 4: Update usage stats (async, don't block response)
            this._updateUsageStats(filteredResults).catch(err => {
                console.error('Failed to update usage stats:', err);
            });

            return filteredResults;

        } catch (error) {
            console.error('Vector search failed:', error);
            throw new Error('Failed to search knowledge base');
        }
    }

    /**
     * Search with category filter
     */
    async searchByCategory(queryText, category, limit = 3, minScore = 0.7) {
        try {
            const queryEmbedding = await embeddingService.generateEmbedding(queryText);

            const results = await KnowledgeBase.aggregate([
                {
                    $vectorSearch: {
                        index: 'vector_index',
                        path: 'embedding',
                        queryVector: queryEmbedding,
                        numCandidates: 100,
                        limit: limit,
                        filter: {
                            status: 'approved',
                            category: category  // Additional filter
                        }
                    }
                },
                {
                    $project: {
                        _id: 1,
                        question: 1,
                        answer: 1,
                        category: 1,
                        score: { $meta: 'vectorSearchScore' }
                    }
                }
            ]);

            return results.filter(r => r.score >= minScore);

        } catch (error) {
            console.error('Category search failed:', error);
            throw error;
        }
    }

    /**
     * Async update of usage statistics
     */
    async _updateUsageStats(results) {
        const updates = results.map(result => ({
            updateOne: {
                filter: { _id: result._id },
                update: {
                    $set: { last_used_at: new Date() },
                    $inc: { usage_count: 1 }
                }
            }
        }));

        if (updates.length > 0) {
            await KnowledgeBase.bulkWrite(updates);
        }
    }

    /**
     * Check if we have relevant knowledge for a query
     * @returns {boolean}
     */
    async hasRelevantKnowledge(queryText, minScore = 0.7) {
        const results = await this.searchSimilar(queryText, 1, minScore);
        return results.length > 0;
    }

}

module.exports = new VectorSearchService();
