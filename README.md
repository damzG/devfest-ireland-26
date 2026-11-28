# 🎅 The Agent-Ready Web: Santa's Workshop ☘️

**Architecting applications for WebMCP** · a beginner workshop for DevFest Ireland

Daidí na Nollag (Santa) has hired an AI **Santa's Helper** to shop for families. The
**North Pole Toy Shop · Dublin Branch** was built for humans with mice, so the Helper keeps
getting lost. In this workshop you'll make the shop *agent-ready* with **WebMCP**: the page
publishes named, described tools, and the browser hands them to the agent.

---

## 🧦 Setup

**You need:** Node 18+ and Chrome. No `npm install`.

0. **Get the code**
   ```bash
   git clone https://github.com/pattyneta/devfest-ireland-26.git
   cd devfest-ireland-26
   ```
   No git? [Download the ZIP](https://github.com/pattyneta/devfest-ireland-26/archive/refs/heads/main.zip) and unzip it.
1. **Turn on WebMCP in Chrome** (146 or newer; the newest Chrome Canary is best)
   - Open `chrome://flags/#enable-webmcp-testing` → **Enabled** → Relaunch
   - Optional: install the [Model Context Tool Inspector](https://chromewebstore.google.com/detail/model-context-tool-inspec/gbpdfapgefenggkahomfgkhfehlcenpd) extension
2. **Run the shop**
   ```bash
   node server.js
   ```
   - Shop: <http://localhost:8026/shop/>
   - Slides: <http://localhost:8026/slides/>
3. **Look at the 🧝 Elf Panel** (the right-hand side of the shop). It shows:
   - ✅ **Real WebMCP**: your browser supports it, and agents or the Inspector see your tools
   - 🧪 **Simulated**: no flag, but **everything in this workshop still works**

> 🆘 **Fallen behind?** Open `/shop/?step=N` (for example `/shop/?step=3`) to load the finished
> code for any step. Add `&sim` to force the simulator.

### Optional: give your coding agent the Modern Web Guidance skills

Google Chrome's [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance)
gives AI coding agents web best practices, including the WebMCP guides this workshop follows.

```bash
npx modern-web-guidance@latest install
# or, for Google Antigravity:
agy plugin install https://github.com/GoogleChrome/modern-web-guidance
```

Then ask your agent: *"Review shop/webmcp.js against the WebMCP guidance."*

---

## 🗺️ What's in the box

```
shop/
  index.html     the toy shop page            ← you edit this in Step 4
  webmcp.js      your WebMCP tools            ← you edit this in Steps 1, 2, 3, 5
  shop.js        the shop's business logic + human UI (shared by humans & agents)
  toys.js        20 Irish-themed toys
  elf-panel.js   workshop helper: tool viewer, tool caller, WebMCP simulator
  loader.js      loads webmcp.js, or a solution with ?step=N
solutions/step-1 … step-5/webmcp.js   finished code for each step (cumulative)
slides/index.html                     interactive deck (← → O S T)
server.js                             tiny zero-dependency static server
```

**The big idea:** `shop.js` already has `searchToys()`, `addToSack()`, `checkout()` and
`sendLetter()`. The buttons call them, and your WebMCP tools call **the same functions**.
Tools are thin adapters, not a second app.

---

## 1️⃣ Step 1: Your first tool (`get-toy-catalogue`)

In `shop/webmcp.js` (`modelContext` and the imports are already at the top):

```js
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
```

✅ Refresh. The Elf Panel shows **1 tool**. Open *"What the agent sees"*, then press
**🎅 Call as Santa's Helper**.

## 2️⃣ Step 2: Inputs with JSON Schema (`search-toys`)

Describe each input with a type **and a description that explains its meaning**
("price in euro", "age in years"). Use `enum` for fixed choices.

```js
modelContext.registerTool({
  name: 'search-toys',
  description:
    'Finds toys that match what a child would like. ' +
    'Combine any filters; leave them all out to see everything.',
  inputSchema: {
    type: 'object',
    properties: {
      query:    { type: 'string', description: 'Words to look for, e.g. "puffin", "music", "Dublin".' },
      maxPrice: { type: 'number', description: 'Highest price in euro the family wants to spend.' },
      age:      { type: 'number', description: "The child's age in years. Only toys suitable for this age are returned." },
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
```

✅ Call it with `age: 3, maxPrice: 15`. You should get a sheep 🐑 and a bath boat 🛶.

## 3️⃣ Step 3: Tools that change the page (`add-to-sack`, `view-sack`)

```js
modelContext.registerTool({
  name: 'add-to-sack',
  description: "Puts a toy into Santa's sack (the shopping cart). Can be undone by the shopper.",
  inputSchema: {
    type: 'object',
    properties: {
      toyId:    { type: 'string', description: 'The toy id from get-toy-catalogue or search-toys, e.g. "puffin-plush".' },
      quantity: { type: 'integer', minimum: 1, maximum: 5, default: 1, description: 'How many to add.' },
    },
    required: ['toyId'],
  },
  async execute({ toyId, quantity = 1 }) {
    const toy = findToy(toyId);
    if (!toy) return { error: `No toy with id "${toyId}".`, validIds: toys.map((t) => t.id) };
    quantity = Number(quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
      return { error: 'quantity must be a whole number from 1 to 5.' };
    }
    try {
      const sack = await addToSack(toyId, quantity);  // resolves AFTER the UI updated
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
  execute: () => getSack(),
});
```

Lessons:
- **Validate** and return helpful `{ error }` objects. The agent can then correct itself.
- **Return after the UI updates**, so what the agent reads matches what the human sees.

✅ Add a puffin from the Elf Panel and watch the sack bounce. Try a made-up toy id too.

## 4️⃣ Step 4: Declarative tools in HTML only (Letter to Santa)

In `shop/index.html`, add three attributes to the existing letter form:

```html
<form id="letter-form"
      toolname="send-letter-to-santa"
      tooldescription="Fill in a child's Christmas letter to Daidí na Nollag (Santa). The child reviews it and presses Send.">
  …
  <textarea name="wish" rows="3" required maxlength="300"
            toolparamdescription="What the child would like for Christmas, in their own words."></textarea>
```

The browser builds the input schema from the form fields. `shop.js` already passes the result
back to the agent:

```js
if (event.agentInvoked) event.respondWith(result);
```

We **don't** add `toolautosubmit`: the agent fills in the letter, and the child presses
*Send*. Use `toolautosubmit` for searches, filters and reversible actions only.

✅ Call it from the Elf Panel. The form fills in and gets a gold outline
(`form:tool-form-active`), then you press **Send up the chimney**.

## 5️⃣ Step 5: Naughty or nice? Safe, dynamic tools (`checkout-sack`)

- Offer checkout **only when the sack has toys**: register with an `AbortController`,
  and call `abort()` to unregister.
- Mark it `consequentialHint: true`. That is a *hint* to the agent, **not** a lock.
- `checkout()` always shows **our own** confirm dialog. The page protects the human.

```js
let checkoutController = null;

onSackChange(({ itemCount }) => {
  if (itemCount > 0 && !checkoutController) {
    checkoutController = new AbortController();
    modelContext.registerTool({
      name: 'checkout-sack',
      description: 'Sends the toys in the sack to the sleigh (places the order). The shopper is always asked to confirm on the page.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { consequentialHint: true },
      execute: () => checkout(),
    }, { signal: checkoutController.signal });
  } else if (itemCount === 0 && checkoutController) {
    checkoutController.abort();
    checkoutController = null;
  }
});
```

✅ Empty sack: no checkout tool. Add a toy: 🛷 `checkout-sack` appears. Call it and our dialog
asks the human. *(The full solution in `solutions/step-5` also avoids unregistering the
tool while its own call is still running.)*

---

## ✅ The Nice list (WebMCP best practices)

From the Modern Web Guidance [WebMCP guide](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/webmcp):

- Specific verb names (`add-to-sack`, not `sack-handler`)
- Descriptions say **what** the tool does and **when** to use it, without repeating the schema
- Accept raw user input, so the agent doesn't have to do maths
- Validate in code and return descriptive errors
- Return **after** the UI updates
- `readOnlyHint` for tools that don't change anything
- Atomic, composable tools, with no "don't call B after A" instructions
- Register and unregister with page context, using `AbortSignal`
- No secrets in client code, and HTTPS only (localhost is fine)
- Confirm consequential actions in **your own** UI

## 🏠 Take-home challenges

1. A `remove-from-sack` tool
2. Make the search form declarative, **with** `toolautosubmit`
3. Add a gift-wrap option (`enum: ['none', 'christmas', 'birthday']`)
4. Listen for `toolactivated` / `toolcancel` on `document.modelContext` and show a
   "Santa's Helper is writing…" banner

## 📚 Read more

- [Chrome: WebMCP overview](https://developer.chrome.com/docs/ai/webmcp)
- [Chrome: Imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api) · [Declarative API](https://developer.chrome.com/docs/ai/webmcp/declarative-api)
- [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance): [agentic JS tools](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools), [agentic forms](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-forms)
- [The WebMCP proposal (W3C Web Machine Learning CG)](https://github.com/webmachinelearning/webmcp)

> ℹ️ WebMCP is experimental and changing fast. The API lives at `document.modelContext`
> (older previews used `navigator.modelContext`). The Elf Panel handles both.

Thank you, and Nollaig Shona! 🎄
