// services/tokenOptimizer.js

class TokenOptimizer {

    /**
     * Estimate token count (rough approximation)
     * More accurate: use tiktoken library
     */
    estimateTokens(text) {
        // Rough estimate: 1 token ≈ 4 characters
        return Math.ceil(text.length / 4);
    }

    /**
     * Optimize context selection to minimize tokens
     */
    optimizeContexts(contexts, maxTokens = 1500) {
        let totalTokens = 0;
        const optimizedContexts = [];

        // Sort by relevance score (highest first)
        const sorted = [...contexts].sort((a, b) => b.score - a.score);

        for (const context of sorted) {
            const contextTokens = this.estimateTokens(context.question + context.answer);

            if (totalTokens + contextTokens <= maxTokens) {
                optimizedContexts.push(context);
                totalTokens += contextTokens;
            } else {
                break;
            }
        }

        return optimizedContexts;
    }

    /**
     * Truncate long answers while preserving meaning
     */
    truncateAnswer(answer, maxTokens = 300) {
        const estimatedTokens = this.estimateTokens(answer);

        if (estimatedTokens <= maxTokens) {
            return answer;
        }

        // Truncate to approximate token limit
        const maxChars = maxTokens * 4;

        // Try to truncate at sentence boundary
        const truncated = answer.substring(0, maxChars);
        const lastPeriod = truncated.lastIndexOf('.');

        if (lastPeriod > maxChars * 0.8) {
            return truncated.substring(0, lastPeriod + 1) + '...';
        }

        return truncated + '...';
    }

    /**
     * Calculate cost for a request
     */
    calculateCost(promptTokens, completionTokens, model = 'gpt-4o-mini') {
        const pricing = {
            'gpt-4o-mini': {
                input: 0.150 / 1_000_000,   // $0.150 per 1M input tokens
                output: 0.600 / 1_000_000,  // $0.600 per 1M output tokens
            },
            'gpt-4o': {
                input: 2.50 / 1_000_000,
                output: 10.00 / 1_000_000,
            },
        };

        const modelPricing = pricing[model] || pricing['gpt-4o-mini'];

        const inputCost = promptTokens * modelPricing.input;
        const outputCost = completionTokens * modelPricing.output;

        return {
            input_cost: inputCost,
            output_cost: outputCost,
            total_cost: inputCost + outputCost,
            total_tokens: promptTokens + completionTokens,
        };
    }

    /**
     * Monthly cost projection
     */
    projectMonthlyCost(avgRequestsPerDay, avgTokensPerRequest = 800) {
        const requestsPerMonth = avgRequestsPerDay * 30;
        const totalTokensPerMonth = requestsPerMonth * avgTokensPerRequest;

        // Assuming 60% input, 40% output split
        const inputTokens = totalTokensPerMonth * 0.6;
        const outputTokens = totalTokensPerMonth * 0.4;

        const cost = this.calculateCost(inputTokens, outputTokens);

        return {
            requests_per_month: requestsPerMonth,
            total_tokens_per_month: totalTokensPerMonth,
            estimated_monthly_cost: cost.total_cost,
            cost_per_request: cost.total_cost / requestsPerMonth,
        };
    }

}

module.exports = new TokenOptimizer();