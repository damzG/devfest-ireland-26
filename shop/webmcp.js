// ⭐ webmcp.js, this is YOUR file for the workshop.
//
// The shop already works for humans. Here you'll make it work for
// Santa's Helper (an AI agent) by registering WebMCP tools.
// After each step, refresh the page and open the 🧝 Elf Panel.

import { toys, categories, searchToys, findToy, addToSack, getSack, checkout, onSackChange } from './shop.js';

const modelContext = document.modelContext;

// ---------------------------------------------------------------------------
// 🎄 STEP 1: Your first tool: get-toy-catalogue
// ---------------------------------------------------------------------------
// Register a read-only tool that returns every toy in the shop.
//

modelContext.registerTool({
  name: 'get-toy-catalogue',
  description:
    "Lists every toy in Daidí na Nollag's Dublin toy shop with its id, price in euro, " +
    'suitable ages and stock. Use it to browse or to find a toy id.',
  inputSchema: { type: 'object', properties: {} },
  annotations: { readOnlyHint: true },
  execute() {
    return toys;          // any JSON-friendly value
  },
});
// ✅ Check: the Elf Panel shows 1 tool. Call it!


// ---------------------------------------------------------------------------
// 🎁 STEP 2: A tool with inputs: search-toys
// ---------------------------------------------------------------------------
// Describe the inputs with JSON Schema, then call searchToys(input).
//   query (string), maxPrice (number), age (number), category (enum: categories)
// Tip: say *what* a value means ("price in euro"), not just its type.
// Tip: if nothing matches, return a helpful message instead of [].
//
// ✅ Check: call it with { "query": "puffin" } and { "age": 3, "maxPrice": 15 }

modelContext.registerTool({
  name: 'search-toys',
  description: 'Finds toys that match what a child would like. ' +
    'Combine any filters; leave them all out to see everything.',
  inputSchema: {
    type: 'object',
    properties: {
      query:    { type: 'string', description: 'Words to look for, e.g. "puffin".' },
      maxPrice: { type: 'number', description: 'Highest price in euro to spend.' },
      age:      { type: 'number', description: "The child's age in years." },
      category: { type: 'string', enum: categories, description: 'Kind of toy.' },
    },
  },
  annotations: { readOnlyHint: true },
  execute(input) {
    const results = searchToys(input);
    if (!results.length) return { results: [], message: 'No toys match. Try fewer filters.', categories };
    return { results };
  },
});

// ---------------------------------------------------------------------------
// 🎅 STEP 3: A tool that changes the page: add-to-sack (+ view-sack)
// ---------------------------------------------------------------------------
// Inputs: toyId (string, required), quantity (integer 1–5, default 1).
// - Validate! Agents make mistakes. Return { error, ... } instead of throwing.
// - `await addToSack(...)`, it resolves AFTER the UI updated.
// Also add a read-only view-sack tool that returns getSack().
//
// ✅ Check: toys bounce into the sack when Santa's Helper adds them.

modelContext.registerTool({
  name: 'add-to-sack',
  description: "Puts a toy into Santa's sack (the cart).",
  inputSchema: {
    type: 'object',
    properties: {
      toyId:    { type: 'string', description: 'Toy id, e.g. "puffin-plush".' },
      quantity: { type: 'integer', minimum: 1, maximum: 5, default: 1 },
    },
    required: ['toyId'],
  },
  async execute({ toyId, quantity = 1 }) {
    if (!findToy(toyId)) {
      return { error: `No toy "${toyId}"`, validIds: toys.map((t) => t.id) };
    }
    const sack = await addToSack(toyId, quantity); // UI updated first
    return { added: { toyId, quantity }, sack };
  },
});


// ---------------------------------------------------------------------------
// ✉️ STEP 4: Declarative tools (this one is in index.html!)
// ---------------------------------------------------------------------------
// Find the Letter to Santa <form> in index.html and add:
//   toolname, tooldescription, and a toolparamdescription on the wish field.
// No JavaScript needed, shop.js already calls event.respondWith().


// ---------------------------------------------------------------------------
// 🛷 STEP 5: Naughty or nice? Safe, context-aware tools: checkout-sack
// ---------------------------------------------------------------------------
// - Only offer checkout when the sack has toys in it: use onSackChange()
//   + an AbortController to register / unregister the tool.
// - Mark it as consequential: annotations: { consequentialHint: true }
// - checkout() still asks the human with our own dialog. Never rely on the
//   agent to ask for permission.

let controller = null;

onSackChange(({ itemCount }) => {
  if (itemCount > 0 && !controller) {
    controller = new AbortController();
    modelContext.registerTool({
      name: 'checkout-sack',
      description: 'Sends the toys in the sack to the sleigh.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { consequentialHint: true },
      execute: () => checkout(),  // shows OUR confirm dialog
    }, { signal: controller.signal });
  } else if (itemCount === 0 && controller) {
    controller.abort();             // unregisters the tool
    controller = null;
  }
});
