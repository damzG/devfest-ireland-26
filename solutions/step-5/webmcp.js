// ⭐ webmcp.js: SOLUTION after Step 5 (complete)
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

// ---------------------------------------------------------------------------
// 🎅 STEP 3: A tool that changes the page: add-to-sack (+ view-sack)
// ---------------------------------------------------------------------------
modelContext.registerTool({
  name: 'add-to-sack',
  description: "Puts a toy into Santa's sack (the shopping cart). Can be undone by the shopper.",
  inputSchema: {
    type: 'object',
    properties: {
      toyId: { type: 'string', description: 'The toy id from get-toy-catalogue or search-toys, e.g. "puffin-plush".' },
      quantity: { type: 'integer', minimum: 1, maximum: 5, default: 1, description: 'How many to add.' },
    },
    required: ['toyId'],
  },
  async execute({ toyId, quantity = 1 }) {
    // Agents make mistakes, validate and explain, don't just throw.
    const toy = findToy(toyId);
    if (!toy) {
      return { error: `No toy with id "${toyId}".`, validIds: toys.map((t) => t.id) };
    }
    quantity = Number(quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
      return { error: 'quantity must be a whole number from 1 to 5.' };
    }
    try {
      // Resolves after the sack on screen has updated.
      const sack = await addToSack(toyId, quantity);
      return { added: { toyId, name: toy.name, quantity }, sack };
    } catch (err) {
      return { error: err.message };
    }
  },
});

modelContext.registerTool({
  name: 'view-sack',
  description: "Shows what is in Santa's sack right now and the total in euro.",
  inputSchema: { type: 'object', properties: {} },
  annotations: { readOnlyHint: true },
  execute() {
    return getSack();
  },
});

// ---------------------------------------------------------------------------
// ✉️ STEP 4: Declarative tools
// ---------------------------------------------------------------------------
// Nothing to do here! Step 4 lives in index.html:
//
// <form id="letter-form"
//       toolname="send-letter-to-santa"
//       tooldescription="Fill in a child's Christmas letter to Daidí na Nollag (Santa). The child reviews it and presses Send.">
//   ...
//   <textarea name="wish" toolparamdescription="What the child would like for Christmas, in their own words."></textarea>
//
// No toolautosubmit: the agent drafts the letter, the child sends it.

// ---------------------------------------------------------------------------
// 🛷 STEP 5: Naughty or nice? Safe, context-aware tools: checkout-sack
// ---------------------------------------------------------------------------
let checkoutController = null;
let checkingOut = false;

function offerCheckoutOnlyWhenUseful() {
  const { itemCount } = getSack();
  if (checkingOut) return; // never pull a tool away while it is running

  if (itemCount > 0 && !checkoutController) {
    // The sack has toys → offer the checkout tool.
    checkoutController = new AbortController();
    modelContext.registerTool({
      name: 'checkout-sack',
      description:
        'Sends the toys in the sack to the sleigh (places the order). ' +
        'The shopper is always asked to confirm on the page.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { consequentialHint: true },
      async execute() {
        checkingOut = true;
        try {
          // Our own dialog asks the human, the hint above is NOT a safety net.
          return await checkout();
        } finally {
          checkingOut = false;
          setTimeout(offerCheckoutOnlyWhenUseful); // tidy up after we've answered
        }
      },
    }, { signal: checkoutController.signal });
  } else if (itemCount === 0 && checkoutController) {
    // Empty sack → nothing to check out, so take the tool away.
    checkoutController.abort();
    checkoutController = null;
  }
}

onSackChange(offerCheckoutOnlyWhenUseful);
