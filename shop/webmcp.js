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
//   modelContext.registerTool({
//     name: 'get-toy-catalogue',
//     description: '...what it does and when an agent should use it...',
//     inputSchema: { type: 'object', properties: {} },
//     annotations: { readOnlyHint: true },
//     execute() {
//       return ...;   // any JSON-friendly value
//     },
//   });
//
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


// ---------------------------------------------------------------------------
// 🎅 STEP 3: A tool that changes the page: add-to-sack (+ view-sack)
// ---------------------------------------------------------------------------
// Inputs: toyId (string, required), quantity (integer 1–5, default 1).
// - Validate! Agents make mistakes. Return { error, ... } instead of throwing.
// - `await addToSack(...)`, it resolves AFTER the UI updated.
// Also add a read-only view-sack tool that returns getSack().
//
// ✅ Check: toys bounce into the sack when Santa's Helper adds them.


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
