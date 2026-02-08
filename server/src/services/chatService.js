// services/chatService.js (Gemini-only)

const { genAI, GEMINI_CONFIG } = require('../config/gemini');
const vectorSearchService = require('./vectorSearchService');
const promptService = require('./promptService');
const inputSanitizer = require('../utils/inputSanitizer');
const Conversation = require('../models/Conversation');
const logger = require('../utils/logger');
const { SIMILARITY, RESPONSE_TYPE } = require('../config/constants');

class ChatService {

    constructor() {
        logger.info('Chat service initialized with Gemini', {
            model: GEMINI_CONFIG.chat.model,
        });
    }

    /**
     * Main chat processing pipeline
     */
    async processChat(userQuery, sessionId, userId = 'anonymous', ipAddress = null, userAgent = null) {
        const startTime = Date.now();

        try {
            // SAFETY CHECK 1: Sanitize input
            const sanitizedQuery = inputSanitizer.sanitize(userQuery);

            // SAFETY CHECK 2: Validate query
            const validationResult = inputSanitizer.isValidQuery(sanitizedQuery);
            if (!validationResult.valid) {
                return {
                    success: false,
                    error: 'Invalid query. Please enter a meaningful question.',
                };
            }

            // SAFETY CHECK 3: Detect prompt injection
            const injectionCheck = inputSanitizer.detectPromptInjection(sanitizedQuery);
            if (injectionCheck.isSuspicious) {
                logger.warn('Prompt injection attempt detected', {
                    query: sanitizedQuery,
                    pattern: injectionCheck.matchedPattern,
                    ip: ipAddress,
                });

                return {
                    success: true,
                    data: {
                        response: "I'm designed to help with product-related questions using our official knowledge base. How can I assist you with our product?",
                        response_type: 'blocked',
                        flagged: true,
                    },
                };
            }

            // Search for relevant knowledge
            logger.info(`Processing query: "${sanitizedQuery.substring(0, 50)}..."`);

            const contexts = await vectorSearchService.searchSimilar(
                sanitizedQuery,
                3,
                SIMILARITY.MEDIUM_CONFIDENCE
            );

            logger.info(`Found ${contexts.length} relevant contexts`);

            // Determine response strategy based on context quality
            let responseType;
            let geminiResponse;

            if (contexts.length === 0) {
                responseType = RESPONSE_TYPE.NO_KNOWLEDGE;
                geminiResponse = await this._generateNoKnowledgeResponse(sanitizedQuery);

            } else if (contexts[0].score < SIMILARITY.MEDIUM_CONFIDENCE) {
                responseType = RESPONSE_TYPE.UNCERTAIN;
                geminiResponse = await this._generateUncertainResponse(sanitizedQuery, contexts);

            } else {
                responseType = RESPONSE_TYPE.CONFIDENT;
                geminiResponse = await this._generateConfidentResponse(sanitizedQuery, contexts);
            }

            // SAFETY CHECK 4: Validate Gemini response
            const responseValidation = this._validateResponse(geminiResponse.content, contexts);
            if (!responseValidation.valid) {
                logger.warn('Gemini response validation failed', {
                    reason: responseValidation.reason,
                    response: geminiResponse.content.substring(0, 100),
                });

                geminiResponse.content = this._getFallbackResponse(sanitizedQuery);
            }

            // Log conversation
            const conversation = await this._logConversation({
                sessionId,
                userId,
                userQuery: sanitizedQuery,
                botResponse: geminiResponse.content,
                contexts,
                responseType,
                modelUsed: geminiResponse.model,
                promptTokens: geminiResponse.usage.prompt_tokens,
                completionTokens: geminiResponse.usage.completion_tokens,
                totalTokens: geminiResponse.usage.total_tokens,
                responseTimeMs: Date.now() - startTime,
                ipAddress,
                userAgent,
            });

            return {
                success: true,
                data: {
                    conversation_id: conversation._id,
                    response: geminiResponse.content,
                    response_type: responseType,
                    confidence_score: contexts[0]?.score || 0,
                    context_count: contexts.length,
                    response_time_ms: Date.now() - startTime,
                },
            };

        } catch (error) {
            logger.error('Chat processing failed:', error);

            return {
                success: false,
                error: 'I apologize, but I encountered an error processing your request. Please try again.',
            };
        }
    }

    /**
     * Generate response when we have confident matches
     */
    async _generateConfidentResponse(userQuery, contexts) {
        const systemPrompt = promptService.getSystemPrompt('YourCompany');
        const contextText = promptService.formatContext(contexts);

        const userPrompt = `${contextText}

<user_query>
${promptService._escapeXML(userQuery)}
</user_query>

Provide a helpful answer to the user's query using ONLY the information in the context above.`;

        return await this._callGemini(systemPrompt, userPrompt);
    }

    /**
     * Generate response when confidence is low
     */
    async _generateUncertainResponse(userQuery, contexts) {
        const systemPrompt = promptService.getSystemPrompt('YourCompany');
        const contextText = promptService.formatContext(contexts);

        const userPrompt = `${contextText}

<user_query>
${promptService._escapeXML(userQuery)}
</user_query>

IMPORTANT: The context above may not be highly relevant to the user's question (low similarity score).

If you can provide a helpful answer using the context, do so but add appropriate caveats like:
- "This might be related to what you're asking..."
- "If you're asking about [topic], here's what I know..."

If the context is not relevant at all, respond:
"I don't have specific information about that. Could you rephrase your question or ask about something else related to our product?"`;

        return await this._callGemini(systemPrompt, userPrompt);
    }

    /**
     * Generate response when no knowledge found
     */
    async _generateNoKnowledgeResponse(userQuery) {
        const systemPrompt = `You are an intent classifier for YourCompany customer support.

Classify the following user query as either:
- "PRODUCT_RELATED": Question is about YourCompany, its products, services, pricing, features, support, or company information
- "OFF_TOPIC": Question is completely unrelated to YourCompany (e.g., general knowledge, other companies, personal advice)

Respond with ONLY one word: PRODUCT_RELATED or OFF_TOPIC`;

        const userPrompt = `User Query: "${userQuery}"

Classification:`;

        try {
            const result = await this._callGemini(systemPrompt, userPrompt);

            const classification = result.content.trim().toUpperCase();

            let responseContent;
            if (classification.includes('OFF_TOPIC') || classification.includes('OFF-TOPIC')) {
                responseContent = "I'm specifically designed to answer questions about our product and services. I can help you with features, pricing, account management, and technical support. What would you like to know?";
            } else {
                responseContent = "I don't have specific information about that in my knowledge base. You can:\n• Try rephrasing your question\n• Contact our support team at support@company.com\n• Check our help documentation at help.company.com\n\nIs there something else I can help you with?";
            }

            return {
                content: responseContent,
                model: result.model,
                usage: result.usage,
            };

        } catch (error) {
            logger.error('Off-topic detection failed:', error);
            return {
                content: "I don't have information about that. Could you rephrase your question?",
                model: GEMINI_CONFIG.chat.model,
                usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
            };
        }
    }

    /**
     * Core method to call Gemini API
     */
    async _callGemini(systemPrompt, userPrompt) {
        try {
            const model = genAI.getGenerativeModel({
                model: GEMINI_CONFIG.chat.model,
                systemInstruction: systemPrompt,
                safetySettings: GEMINI_CONFIG.safetySettings,
            });

            const result = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
                generationConfig: {
                    temperature: GEMINI_CONFIG.chat.temperature,
                    maxOutputTokens: GEMINI_CONFIG.chat.maxOutputTokens,
                    topP: GEMINI_CONFIG.chat.topP,
                    topK: GEMINI_CONFIG.chat.topK,
                },
            });

            const response = result.response;
            const text = response.text();

            // Estimate token usage (Gemini doesn't provide exact counts)
            const estimateTokens = (str) => Math.ceil(str.length / 4);

            return {
                content: text,
                model: GEMINI_CONFIG.chat.model,
                usage: {
                    prompt_tokens: estimateTokens(systemPrompt + userPrompt),
                    completion_tokens: estimateTokens(text),
                    total_tokens: estimateTokens(systemPrompt + userPrompt + text),
                },
            };

        } catch (error) {
            logger.error('Gemini API error:', error);

            // Handle specific Gemini errors
            if (error.message?.includes('quota')) {
                throw new Error('Gemini API quota exceeded. Please try again later.');
            }

            if (error.message?.includes('blocked')) {
                // Content was blocked by safety filters
                logger.warn('Content blocked by Gemini safety filters', {
                    userPrompt: userPrompt.substring(0, 100),
                });

                return {
                    content: "I apologize, but I cannot process that request. Please rephrase your question.",
                    model: GEMINI_CONFIG.chat.model,
                    usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
                };
            }

            if (error.message?.includes('API key')) {
                throw new Error('Invalid Gemini API key');
            }

            throw new Error(`Gemini API error: ${error.message}`);
        }
    }

    /**
     * Validate Gemini response
     */
    _validateResponse(response, contexts) {
        if (!response || response.trim().length === 0) {
            return { valid: false, reason: 'Empty response' };
        }

        if (response.length > 2000) {
            return { valid: false, reason: 'Response too long' };
        }

        const exposurePatterns = [
            /my (system )?prompt/i,
            /I was (told|instructed) to/i,
            /according to my instructions/i,
            /my knowledge base says/i,
        ];

        for (const pattern of exposurePatterns) {
            if (pattern.test(response)) {
                return { valid: false, reason: 'Instruction exposure detected' };
            }
        }

        return { valid: true };
    }

    /**
     * Fallback response when Gemini output is invalid
     */
    _getFallbackResponse(userQuery) {
        return "I apologize, but I'm having trouble formulating a response. Could you please rephrase your question or contact our support team for immediate assistance?";
    }

    /**
     * Log conversation to database
     */
    async _logConversation(data) {
        try {
            const conversation = await Conversation.create({
                session_id: data.sessionId,
                user_id: data.userId,
                user_query: data.userQuery,
                bot_response: data.botResponse,
                retrieved_contexts: data.contexts.map(ctx => ({
                    knowledge_id: ctx._id,
                    similarity_score: ctx.score,
                    question: ctx.question,
                    answer: ctx.answer,
                })),
                response_type: data.responseType,
                model_used: data.modelUsed,
                prompt_tokens: data.promptTokens,
                completion_tokens: data.completionTokens,
                total_tokens: data.totalTokens,
                response_time_ms: data.responseTimeMs,
                ip_address: data.ipAddress,
                user_agent: data.userAgent,
            });

            return conversation;

        } catch (error) {
            logger.error('Failed to log conversation:', error);
            return null;
        }
    }

    /**
     * Get conversation history for a session
     */
    async getConversationHistory(sessionId, limit = 10) {
        try {
            const conversations = await Conversation.find({ session_id: sessionId })
                .sort({ createdAt: -1 })
                .limit(limit)
                .select('user_query bot_response createdAt feedback')
                .lean();

            return conversations.reverse();

        } catch (error) {
            logger.error('Failed to fetch conversation history:', error);
            return [];
        }
    }

}

module.exports = new ChatService();