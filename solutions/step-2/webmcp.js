// ⭐ webmcp.js: SOLUTION after Step 2
// Every tool below reuses the shop's existing functions: one source of truth
// for humans and agents.

import { toys, categories, searchToys, findToy, addToSack, getSack, checkout, onSackChange } from '../../shop/shop.js';

const modelContext = document.modelContext;

// ---------------------------------------------------------------------------
// 🎄 STEP 1: Your first tool: get-toy-catalogue
// ---------------------------------------------------------------------------
modelContext.registerTool({
  name: 'get-toy-catalogue',
  description:
    "Lists every toy in Daidí na Nollag's Dublin toy shop with its id, price in euro, " +
    'suitable ages and stock. Use it to browse or to find a toy id.',
  inputSchema: { type: 'object', properties: {} },
  annotations: { readOnlyHint: true },
  execute() {
    return toys;
  },
});

// ---------------------------------------------------------------------------
// 🎁 STEP 2: A tool with inputs: search-toys
// ---------------------------------------------------------------------------
modelContext.registerTool({
  name: 'search-toys',
  description:
    'Finds toys that match what a child would like. Combine any filters; ' +
    'leave them all out to see everything.',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Words to look for, e.g. "puffin", "music", "Dublin".' },
      maxPrice: { type: 'number', description: 'Highest price in euro the family wants to spend.' },
      age: { type: 'number', description: "The child's age in years. Only toys suitable for this age are returned." },
      category: { type: 'string', enum: categories, description: 'Kind of toy.' },
    },
  },
  annotations: { readOnlyHint: true },
  execute(input) {
    const results = searchToys(input);
    if (!results.length) {
      return { results: [], message: 'No toys match. Try fewer filters or a higher maxPrice.', categories };
    }
    return { results };
  },
});
