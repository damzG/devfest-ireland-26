// ⭐ webmcp.js: SOLUTION after Step 1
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
