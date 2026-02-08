// scripts/debugGeminiEmbedding.js

require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function debugEmbedding() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    console.log('=== Testing Different Gemini Embedding Models ===\n');

    const modelsToTest = [
        'text-embedding-004',
        'embedding-001',
        'models/text-embedding-004',
        'models/embedding-001',
    ];

    const testText = "What is your pricing?";

    for (const modelName of modelsToTest) {
        console.log(`\nTesting model: ${modelName}`);
        console.log('─'.repeat(50));

        try {
            const model = genAI.getGenerativeModel({ model: modelName });

            // Try embedContent
            const result = await model.embedContent({
                content: { parts: [{ text: testText }] },
                taskType: "RETRIEVAL_DOCUMENT",
            });

            const embedding = result.embedding.values;

            console.log(`✅ Success!`);
            console.log(`   Dimensions: ${embedding.length}`);
            console.log(`   First 3 values: [${embedding.slice(0, 3).map(v => v.toFixed(4)).join(', ')}]`);

            if (embedding.length === 768) {
                console.log(`   ✅ CORRECT DIMENSIONS (768)`);
            } else {
                console.log(`   ⚠️  WRONG DIMENSIONS (expected 768, got ${embedding.length})`);
            }

        } catch (error) {
            console.log(`❌ Failed: ${error.message}`);
        }
    }

    console.log('\n' + '='.repeat(50));
    console.log('Recommendation: Use the model with 768 dimensions');
}

debugEmbedding().catch(console.error);