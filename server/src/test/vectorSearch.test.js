// test/vectorSearch.test.js
import vectorSearchService from '../services/vectorSearchService.js';

async function testVectorSearch() {

    // Test 1: Exact match
    console.log('\n=== Test 1: Exact Match ===');
    const test1 = await vectorSearchService.searchSimilar("What is your pricing?");
    console.log(`Results: ${test1.length}, Top score: ${test1[0]?.score}`);

    // Test 2: Paraphrased question
    console.log('\n=== Test 2: Paraphrased ===');
    const test2 = await vectorSearchService.searchSimilar("How much does it cost?");
    console.log(`Results: ${test2.length}, Top score: ${test2[0]?.score}`);

    // Test 3: Unrelated query
    console.log('\n=== Test 3: Unrelated ===');
    const test3 = await vectorSearchService.searchSimilar("What is the weather today?");
    console.log(`Results: ${test3.length}, Top score: ${test3[0]?.score || 'N/A'}`);

    // Test 4: Category filter
    console.log('\n=== Test 4: Category Filter ===');
    const test4 = await vectorSearchService.searchByCategory("refund policy", "support");
    console.log(`Results: ${test4.length}`);

}

testVectorSearch().catch(console.error);