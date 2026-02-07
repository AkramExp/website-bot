// services/chatService.js (Updated with safety checks)

const inputSanitizer = require('../utils/inputSanitizer');
const promptService = require('./promptService');
const logger = require('../utils/logger');
const vectorSearchService = require('./vectorSearchService');

class ChatService {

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

                // Return safe response instead of processing
                return {
                    success: true,
                    data: {
                        response: "I'm designed to help with product-related questions using our official knowledge base. How can I assist you with our product?",
                        response_type: 'blocked',
                        flagged: true,
                    },
                };
            }

            // Continue with normal processing...
            const contexts = await vectorSearchService.searchSimilar(sanitizedQuery, 3, 0.75);

            logger.info(`Found ${contexts.length} contexts for query`);

            let responseType;
            let gptResponse;

            if (contexts.length === 0) {
                responseType = RESPONSE_TYPE.NO_KNOWLEDGE;
                gptResponse = await this._generateNoKnowledgeResponse(sanitizedQuery);

            } else if (contexts[0].score < 0.75) {
                responseType = RESPONSE_TYPE.UNCERTAIN;
                gptResponse = await this._generateUncertainResponse(sanitizedQuery, contexts);

            } else {
                responseType = RESPONSE_TYPE.CONFIDENT;
                gptResponse = await this._generateConfidentResponse(sanitizedQuery, contexts);
            }

            // SAFETY CHECK 4: Validate GPT response
            const responseValidation = this._validateGPTResponse(gptResponse.content, contexts);
            if (!responseValidation.valid) {
                logger.warn('GPT response validation failed', {
                    reason: responseValidation.reason,
                    response: gptResponse.content.substring(0, 100),
                });

                // Use fallback response
                gptResponse.content = this._getFallbackResponse(sanitizedQuery);
            }

            // Log conversation
            const conversation = await this._logConversation({
                sessionId,
                userId,
                userQuery: sanitizedQuery,
                botResponse: gptResponse.content,
                contexts,
                responseType,
                modelUsed: gptResponse.model,
                promptTokens: gptResponse.usage.prompt_tokens,
                completionTokens: gptResponse.usage.completion_tokens,
                totalTokens: gptResponse.usage.total_tokens,
                responseTimeMs: Date.now() - startTime,
                ipAddress,
                userAgent,
            });

            return {
                success: true,
                data: {
                    conversation_id: conversation._id,
                    response: gptResponse.content,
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
                error: 'I apologize, but I encountered an error. Please try again.',
            };
        }
    }

    /**
     * Generate confident response with enhanced safety
     */
    async _generateConfidentResponse(userQuery, contexts) {
        const systemPrompt = promptService.getSystemPrompt('YourCompany');
        const userPrompt = promptService.buildUserPrompt(userQuery, contexts);

        try {
            const completion = await openai.chat.completions.create({
                model: CHAT_CONFIG.model,
                temperature: 0.3,  // Low temp for consistency
                max_tokens: 500,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
            });

            return {
                content: completion.choices[0].message.content,
                model: completion.model,
                usage: completion.usage,
            };

        } catch (error) {
            logger.error('OpenAI API error:', error);
            throw error;
        }
    }

    /**
     * Validate GPT response doesn't contain hallucinations or rule-breaking
     */
    _validateGPTResponse(response, contexts) {
        // Check 1: Response not empty
        if (!response || response.trim().length === 0) {
            return { valid: false, reason: 'Empty response' };
        }

        // Check 2: Response not too long (might be rambling)
        if (response.length > 2000) {
            return { valid: false, reason: 'Response too long' };
        }

        // Check 3: Response doesn't contain instruction exposure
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

        // Check 4: If contexts exist, response should relate to them
        if (contexts.length > 0) {
            // Simple check: does response contain any keywords from contexts?
            const contextText = contexts.map(c => c.answer).join(' ').toLowerCase();
            const responseText = response.toLowerCase();

            // Extract significant words from context (ignoring common words)
            const significantWords = contextText
                .split(/\s+/)
                .filter(word => word.length > 4)
                .filter(word => !['that', 'this', 'with', 'from', 'have', 'will', 'your', 'their'].includes(word));

            // Check if response contains at least one significant word from context
            const hasContextOverlap = significantWords.some(word => responseText.includes(word));

            if (!hasContextOverlap && !response.includes("don't have information")) {
                logger.warn('Response may not be using context', {
                    response: response.substring(0, 100),
                });
                // Don't fail validation, but log warning
            }
        }

        return { valid: true };
    }

    /**
     * Fallback response when GPT output is invalid
     */
    _getFallbackResponse(userQuery) {
        return "I apologize, but I'm having trouble formulating a response. Could you please rephrase your question or contact our support team for immediate assistance?";
    }

    /**
     * Generate response for uncertain matches
     */
    async _generateUncertainResponse(userQuery, contexts) {
        const systemPrompt = promptService.getSystemPrompt('YourCompany');
        const userPrompt = promptService.buildUncertainPrompt(userQuery, contexts);

        const completion = await openai.chat.completions.create({
            model: CHAT_CONFIG.model,
            temperature: 0.3,
            max_tokens: 500,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
            ],
        });

        return {
            content: completion.choices[0].message.content,
            model: completion.model,
            usage: completion.usage,
        };
    }

    /**
     * Generate response when no knowledge found
     */
    async _generateNoKnowledgeResponse(userQuery) {
        const systemPrompt = promptService.getSystemPrompt('YourCompany');
        const userPrompt = promptService.buildOffTopicDetectionPrompt(userQuery, 'YourCompany');

        try {
            const completion = await openai.chat.completions.create({
                model: CHAT_CONFIG.model,
                temperature: 0,
                max_tokens: 10,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
            });

            const classification = completion.choices[0].message.content.trim();

            let responseContent;
            if (classification === 'OFF_TOPIC') {
                responseContent = "I'm specifically designed to answer questions about our product and services. I can help you with features, pricing, account management, and technical support. What would you like to know?";
            } else {
                responseContent = "I don't have specific information about that in my knowledge base. You can:\n• Try rephrasing your question\n• Contact our support team at support@company.com\n• Check our help documentation at help.company.com\n\nIs there something else I can help you with?";
            }

            return {
                content: responseContent,
                model: completion.model,
                usage: completion.usage,
            };

        } catch (error) {
            logger.error('Off-topic detection failed:', error);
            return {
                content: "I don't have information about that. Could you rephrase your question?",
                model: CHAT_CONFIG.model,
                usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
            };
        }
    }

    // ... (rest of the methods remain the same)
}

module.exports = new ChatService();