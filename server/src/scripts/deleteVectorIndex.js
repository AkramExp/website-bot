// scripts/deleteVectorIndex.js

require('dotenv').config();
const { MongoClient } = require('mongodb');

async function deleteVectorIndex() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();
        console.log('✓ Connected to MongoDB\n');

        const db = client.db('chatbot');
        const collection = db.collection('knowledgebases');

        // List existing indexes
        const indexes = await collection.listSearchIndexes().toArray();
        console.log('Existing search indexes:');
        indexes.forEach(idx => console.log(`  - ${idx.name} (${idx.status})`));

        // Find vector_index
        const vectorIndex = indexes.find(idx => idx.name === 'vector_index');

        if (!vectorIndex) {
            console.log('\n⚠️  No index named "vector_index" found');
            return;
        }

        console.log('\nDeleting vector_index...');
        await collection.dropSearchIndex('vector_index');
        console.log('✓ Index deleted');

        console.log('\n✅ Done! Now create a new 768-dimension index.');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await client.close();
    }
}

deleteVectorIndex();