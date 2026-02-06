// scripts/seedKnowledge.js

import mongoose from 'mongoose';
import KnowledgeBase from '../models/knowledgeBase.model.js'
import embeddingService from '../services/embeddingService.js'

const SEED_DATA = [
    {
        question: "What is your pricing?",
        answer: "We offer three plans: Basic ($9/month), Pro ($29/month), and Enterprise (custom pricing). All plans include a 14-day free trial.",
        category: "pricing"
    },
    {
        question: "How do I cancel my subscription?",
        answer: "You can cancel anytime from Settings > Billing > Cancel Subscription. You'll retain access until the end of your billing period.",
        category: "billing"
    },
    // Add more...
];

async function seedKnowledge() {
    await mongoose.connect(process.env.MONGODB_URI);

    for (const item of SEED_DATA) {
        console.log(`Generating embedding for: ${item.question}`);

        const embedding = await embeddingService.generateKnowledgeEmbedding(
            item.question,
            item.answer
        );

        await KnowledgeBase.create({
            question: item.question,
            answer: item.answer,
            category: item.category,
            embedding: embedding,
            status: 'approved',
            source: 'admin_seeded',
            version: 1,
            created_by: null,
            approved_by: null,
            created_at: new Date(),
            approved_at: new Date(),
            usage_count: 0
        });

        console.log('✓ Saved');
    }

    console.log('\n✅ Knowledge base seeded successfully');
    await mongoose.disconnect();
}

seedKnowledge().catch(console.error);