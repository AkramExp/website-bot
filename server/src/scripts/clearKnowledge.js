// scripts/clearKnowledge.js

require('dotenv').config();
const mongoose = require('mongoose');
const KnowledgeBase = require('../models/KnowledgeBase');

async function clearKnowledge() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✓ Connected to MongoDB\n');

        const count = await KnowledgeBase.countDocuments();
        console.log(`Found ${count} knowledge entries`);

        if (count === 0) {
            console.log('Knowledge base is already empty');
            await mongoose.disconnect();
            return;
        }

        console.log('\n⚠️  WARNING: This will delete ALL knowledge entries!');
        console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...\n');

        // Wait 5 seconds
        await new Promise(resolve => setTimeout(resolve, 5000));

        const result = await KnowledgeBase.deleteMany({});
        console.log(`✓ Deleted ${result.deletedCount} knowledge entries`);

        console.log('\n✅ Knowledge base cleared');
        console.log('You can now run: node scripts/seedKnowledge.js');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await mongoose.disconnect();
    }
}

clearKnowledge();