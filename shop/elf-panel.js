/* 🧝 The Elf Panel, a workshop helper, NOT part of the WebMCP lesson.
 *
 * - If your Chrome has WebMCP (document.modelContext), it uses the real API and
 *   just watches which tools you register, so the Model Context Tool Inspector
 *   extension (or any real agent) sees exactly the same tools.
 * - If not, it installs a small simulator at document.modelContext so the same
 *   workshop code still works in any browser.
 *
 * Either way it shows every tool "the way an agent sees it" and lets you play
 * Santa's Helper by calling tools by hand.
 */
(() => {
  'use strict';

  // ----- 1. Find (or simulate) the model context ---------------------------
  // Recent Chrome: document.modelContext. Early previews: navigator.modelContext.
  // Add ?sim to the URL to force the simulator (handy to show "no flag" mode).
  const forceSim = new URLSearchParams(location.search).has('sim');
  const native = forceSim ? null : (document.modelContext ?? navigator.modelContext ?? null);
  if (native && !document.modelContext) {
    try { document.modelContext = native; } catch { /* read-only, fine */ }
  }

  const tools = new Map(); // name -> { config, kind: 'imperative' | 'declarative', form? }
  const log = [];

  function track(config) {
    const wrapped = {
      ...config,
      async execute(input, ctx) {
        addLog('call', config.name, input);
        try {
          const result = await config.execute(input ?? {}, ctx ?? {});
          addLog('result', config.name, result);
          return result;
        } catch (err) {
          addLog('error', config.name, String(err?.message ?? err));
          throw err;
        }
      },
    };
    return wrapped;
  }

  function remember(config, options) {
    if (!config?.name || typeof config.execute !== 'function') {
      console.warn('[Elf Panel] A tool needs at least a name and an execute function', config);
    }
    tools.set(config.name, { config, kind: 'imperative' });
    options?.signal?.addEventListener('abort', () => {
      tools.delete(config.name);
      addLog('info', config.name, 'unregistered');
      render();
    }, { once: true });
    addLog('info', config.name, 'registered');
    render();
  }

  let mode;
  if (native && typeof native.registerTool === 'function') {
    mode = 'native';
    const originalRegister = native.registerTool.bind(native);
    native.registerTool = function (config, options) {
      const wrapped = track(config);
      remember(wrapped, options);
      return originalRegister(wrapped, options);
    };
  } else {
    mode = 'simulated';
    const sim = new EventTarget();
    sim.registerTool = async (config, options) => {
      if (tools.has(config.name)) throw new Error(`A tool called "${config.name}" is already registered`);
      if (options?.signal?.aborted) return;
      remember(track(config), options);
    };
    sim.unregisterTool = (name) => { tools.delete(name); render(); };
    sim.getTools = async () => [...tools.values()].map((t) => describe(t));
    sim.executeTool = (tool, input) => invoke(typeof tool === 'string' ? tool : tool.name, input);
    try {
      Object.defineProperty(document, 'modelContext', { value: sim, configurable: true });
    } catch {
      document.modelContext = sim;
    }
  }

  // ----- 2. Declarative tools: <form toolname="..."> ------------------------
  function schemaFromForm(form) {
    const properties = {};
    const required = [];
    for (const el of form.elements) {
      if (!el.name || el.type === 'submit' || el.type === 'button') continue;
      if (properties[el.name]) continue;
      const prop = { type: el.type === 'number' || el.type === 'range' ? 'number' : el.type === 'checkbox' ? 'boolean' : 'string' };
      const label = el.closest('label')?.childNodes[0]?.textContent?.trim();
      const desc = el.getAttribute('toolparamdescription')
        ?? el.closest('fieldset')?.getAttribute('toolparamdescription')
        ?? label;
      if (desc) prop.description = desc;
      if (el.tagName === 'SELECT') prop.enum = [...el.options].map((o) => o.value).filter(Boolean);
      if (el.type === 'radio') {
        prop.enum = [...form.querySelectorAll(`input[type=radio][name="${el.name}"]`)].map((r) => r.value);
      }
      if (el.min) prop.minimum = Number(el.min);
      if (el.max) prop.maximum = Number(el.max);
      if (el.maxLength > 0) prop.maxLength = el.maxLength;
      properties[el.name] = prop;
      if (el.required) required.push(el.name);
    }
    return { type: 'object', properties, ...(required.length ? { required } : {}) };
  }

  let formSignature = '';
  function scanForms() {
    const forms = [...document.querySelectorAll('form[toolname]')];
    const sig = forms.map((f) => [f.getAttribute('toolname'), f.getAttribute('tooldescription'), f.hasAttribute('toolautosubmit'),
      [...f.querySelectorAll('[toolparamdescription]')].map((el) => el.getAttribute('toolparamdescription')).join('|')].join('~')).join('#');
    if (sig === formSignature) return; // nothing changed, avoid re-render loops
    formSignature = sig;
    for (const [name, t] of tools) {
      if (t.kind === 'declarative' && (!t.form.isConnected || t.form.getAttribute('toolname') !== name)) tools.delete(name);
    }
    for (const form of forms) {
      const name = form.getAttribute('toolname');
      tools.set(name, {
        kind: 'declarative',
        form,
        config: {
          name,
          description: form.getAttribute('tooldescription') ?? '',
          inputSchema: schemaFromForm(form),
          autoSubmit: form.hasAttribute('toolautosubmit'),
        },
      });
    }
    render();
  }

  // Simulates what the browser does when an agent calls a declarative tool.
  function invokeForm(form, input, autoSubmit) {
    for (const [key, value] of Object.entries(input)) {
      const field = form.elements.namedItem(key);
      if (!field) continue;
      if (field.type === 'checkbox') field.checked = Boolean(value);
      else field.value = value;
    }
    const submitBtn = form.querySelector('[type=submit], button:not([type])');
    form.classList.add('tool-form-active');
    submitBtn?.classList.add('tool-submit-active');
    const done = () => { form.classList.remove('tool-form-active'); submitBtn?.classList.remove('tool-submit-active'); };
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });

    return new Promise((resolve, reject) => {
      const onSubmit = (event) => {
        Object.defineProperty(event, 'agentInvoked', { value: true });
        let responded = false;
        Object.defineProperty(event, 'respondWith', {
          value: (p) => { responded = true; Promise.resolve(p).then(resolve, reject); },
        });
        // After the page's own handlers ran:
        setTimeout(() => {
          done();
          if (!responded) resolve({ status: 'submitted', note: 'The page did not call event.respondWith()' });
        });
      };
      form.addEventListener('submit', onSubmit, { once: true, capture: true });
      form.addEventListener('reset', () => { done(); form.removeEventListener('submit', onSubmit, true); resolve({ status: 'cancelled' }); }, { once: true });
      if (!form.reportValidity()) {
        form.removeEventListener('submit', onSubmit, true);
        done();
        resolve({ error: 'The form is not valid, check the required fields.' });
        return;
      }
      if (autoSubmit) form.requestSubmit(submitBtn ?? undefined);
      else addLog('info', form.getAttribute('toolname'), 'Form filled, waiting for a human to press submit…');
    });
  }

  async function invoke(name, input = {}) {
    const t = tools.get(name);
    if (!t) throw new Error(`No tool called "${name}"`);
    if (t.kind === 'declarative') {
      addLog('call', name, input);
      const result = await invokeForm(t.form, input, t.config.autoSubmit);
      addLog('result', name, result);
      return result;
    }
    return t.config.execute(input, { signal: new AbortController().signal });
  }

  function describe(t) {
    const { name, description, inputSchema, annotations } = t.config;
    return { name, description, inputSchema: inputSchema ?? { type: 'object', properties: {} }, ...(annotations ? { annotations } : {}) };
  }

  // ----- 3. UI -------------------------------------------------------------
  let root, listEl, logEl, countEl, open = false;

  function addLog(type, name, data) {
    log.unshift({ type, name, data, time: new Date().toLocaleTimeString() });
    log.length = Math.min(log.length, 40);
    if (type === 'call' && root) pulse();
    renderLog();
  }

  function pulse() {
    const head = root.querySelector('.elf-head');
    head.classList.remove('elf-flash');
    void head.offsetWidth;
    head.classList.add('elf-flash');
    const btn = root.querySelector('.elf-toggle');
    btn.classList.remove('elf-pulse');
    void btn.offsetWidth;
    btn.classList.add('elf-pulse');
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const json = (v) => esc(JSON.stringify(v, null, 2));

  function fieldFor(key, prop, required) {
    const label = `<span>${esc(key)}${required ? ' *' : ''}</span>`;
    const hint = prop.description ? `<small>${esc(prop.description)}</small>` : '';
    if (prop.enum) {
      return `<label>${label}<select name="${esc(key)}"><option value="">Choose…</option>${prop.enum.map((v) => `<option>${esc(v)}</option>`).join('')}</select>${hint}</label>`;
    }
    if (prop.type === 'boolean') return `<label class="elf-check"><input type="checkbox" name="${esc(key)}">${label}${hint}</label>`;
    const type = prop.type === 'number' || prop.type === 'integer' ? 'number' : 'text';
    return `<label>${label}<input name="${esc(key)}" type="${type}" step="any">${hint}</label>`;
  }

  function render() {
    if (!root) return;
    const openNames = new Set([...listEl.querySelectorAll('.elf-tool[open]')].map((d) => d.dataset.name));
    countEl.textContent = tools.size;
    if (!tools.size) {
      listEl.innerHTML = `<p class="elf-empty">No tools yet. Santa's Helper can only <em>look</em> at this page, it has nothing to call.<br><br>Open <code>shop/webmcp.js</code> and start Step 1! 🎄</p>`;
      return;
    }
    listEl.innerHTML = [...tools.values()].map((t) => {
      const d = describe(t);
      const props = d.inputSchema.properties ?? {};
      const req = d.inputSchema.required ?? [];
      const badges = [
        `<span class="elf-badge ${t.kind}">${t.kind}</span>`,
        d.annotations?.readOnlyHint ? '<span class="elf-badge ro">read-only</span>' : '',
        d.annotations?.consequentialHint ? '<span class="elf-badge danger">consequential</span>' : '',
        t.kind === 'declarative' && !t.config.autoSubmit ? '<span class="elf-badge human">human submits</span>' : '',
      ].join('');
      return `
        <details class="elf-tool" data-name="${esc(d.name)}"${openNames.has(d.name) ? ' open' : ''}>
          <summary><code>${esc(d.name)}</code>${badges}</summary>
          <p>${esc(d.description) || '<em>⚠️ No description, the agent has to guess what this does!</em>'}</p>
          <details class="elf-raw"><summary>👀 What the agent sees</summary><pre>${json(d)}</pre></details>
          <form class="elf-call">
            ${Object.entries(props).map(([k, p]) => fieldFor(k, p, req.includes(k))).join('') || '<small>No inputs</small>'}
            <button type="submit">🎅 Call as Santa's Helper</button>
          </form>
        </details>`;
    }).join('');
  }

  function renderLog() {
    if (!logEl) return;
    const icon = { call: '🧝➡️', result: '✅', error: '❌', info: 'ℹ️' };
    logEl.innerHTML = log.map((l) => `
      <li class="elf-log-${l.type}"><span>${icon[l.type]} <code>${esc(l.name)}</code> <time>${l.time}</time></span>
      ${l.data !== undefined ? `<pre>${typeof l.data === 'string' ? esc(l.data) : json(l.data)}</pre>` : ''}</li>`).join('');
  }

  function readCallForm(form, schema) {
    const input = {};
    for (const [key, prop] of Object.entries(schema.properties ?? {})) {
      const el = form.elements.namedItem(key);
      if (!el) continue;
      if (prop.type === 'boolean') { if (el.checked) input[key] = true; continue; }
      if (el.value === '') continue;
      input[key] = prop.type === 'number' || prop.type === 'integer' ? Number(el.value) : el.value;
    }
    return input;
  }

  function mount() {
    root = document.createElement('div');
    root.className = 'elf-root';
    root.innerHTML = `
      <style>
        .elf-root { position: fixed; right: 1rem; bottom: 1rem; z-index: 1000; font: 14px/1.4 system-ui, sans-serif; color: #1d2a24; }
        .elf-toggle { background: #0b6e4f; color: #fff; border: 3px solid #f2c14e; border-radius: 999px; padding: .6rem 1rem; font-weight: 700; cursor: pointer; box-shadow: 0 6px 18px rgb(0 0 0 / .25); }
        .elf-root .elf-toggle:hover { background: #08513a; color: #fff; transform: translateY(-2px); box-shadow: 0 10px 24px rgb(0 0 0 / .35); }
        .elf-root .elf-toggle { transition: transform .15s, box-shadow .15s, background .15s; }
        .elf-root .elf-call button:hover { background: #a50d26; color: #fff; }
        .elf-root .elf-close:hover { background: rgb(255 255 255 / .15); color: #fff; border-radius: 8px; }
        .elf-toggle b { background: #c8102e; border-radius: 999px; padding: 0 .45rem; margin-left: .3rem; }
        .elf-pulse { animation: elf-pulse .6s; }
        @keyframes elf-pulse { 50% { transform: scale(1.15) rotate(-4deg); } }
        :root { --elf-w: clamp(340px, 30vw, 460px); }
        html.elf-docked body { margin-right: var(--elf-w); }
        .elf-drawer { display: none; position: fixed; top: 0; right: 0; bottom: 0; width: var(--elf-w); overflow-y: auto; background: #fffaf0; border-left: 4px solid #f2c14e; box-shadow: -10px 0 30px rgb(0 0 0 / .25); z-index: 1000; }
        .elf-root.open .elf-drawer { display: block; }
        .elf-root.open .elf-toggle { display: none; }
        .elf-flash { animation: elf-flash .7s; }
        @keyframes elf-flash { 40% { background: #c8102e; } }
        @media (max-width: 900px) {
          html.elf-docked body { margin-right: 0; padding-bottom: 60vh; }
          .elf-drawer { top: auto; left: 0; width: auto; height: 60vh; border-left: 0; border-top: 4px solid #f2c14e; box-shadow: 0 -10px 30px rgb(0 0 0 / .25); }
        }
        .elf-head { position: sticky; top: 0; background: #0b6e4f; color: #fff; padding: .7rem 1rem; z-index: 1; }
        .elf-head h2 { margin: 0; font-size: 1.05rem; color: #fff; }
        .elf-mode { font-size: .8rem; margin-top: .2rem; opacity: .95; }
        .elf-mode.native { color: #b9f6ca; }
        .elf-mode.simulated { color: #ffe08a; }
        .elf-body { padding: .75rem 1rem 1rem; }
        .elf-body h3 { font-size: .85rem; text-transform: uppercase; letter-spacing: .06em; color: #5b6b63; margin: 1rem 0 .4rem; }
        .elf-tool { background: #fff; border: 1px solid #e6dfcf; border-radius: 10px; padding: .5rem .7rem; margin-bottom: .5rem; }
        .elf-tool > summary { cursor: pointer; display: flex; flex-wrap: wrap; gap: .3rem; align-items: center; }
        .elf-tool > summary code { font-weight: 700; color: #08513a; margin-right: .2rem; }
        .elf-tool p { margin: .4rem 0; color: #3b4a43; }
        .elf-badge { font-size: .7rem; border-radius: 999px; padding: .05rem .45rem; background: #eee; }
        .elf-badge.imperative { background: #e3f2fd; color: #0d47a1; }
        .elf-badge.declarative { background: #f3e5f5; color: #6a1b9a; }
        .elf-badge.ro { background: #e8f5e9; color: #1b5e20; }
        .elf-badge.danger { background: #ffebee; color: #b71c1c; }
        .elf-badge.human { background: #fff3e0; color: #e65100; }
        .elf-raw summary { cursor: pointer; font-size: .8rem; color: #5b6b63; }
        .elf-root pre { background: #1d2a24; color: #d7f5e6; padding: .5rem; border-radius: 8px; overflow: auto; font-size: .75rem; max-height: 220px; margin: .3rem 0; white-space: pre-wrap; word-break: break-word; }
        .elf-call { display: grid; gap: .4rem; margin-top: .5rem; }
        .elf-call label { display: grid; gap: .15rem; font-size: .8rem; }
        .elf-call label span { font-weight: 600; font-family: ui-monospace, monospace; }
        .elf-call small { color: #5b6b63; }
        .elf-call input, .elf-call select { padding: .35rem .5rem; border: 1px solid #e6dfcf; border-radius: 6px; font: inherit; }
        .elf-check { grid-template-columns: auto 1fr; align-items: center; }
        .elf-call button { justify-self: start; background: #c8102e; color: #fff; border: 0; border-radius: 999px; padding: .4rem .9rem; font-weight: 700; cursor: pointer; }
        .elf-log { list-style: none; margin: 0; padding: 0; }
        .elf-log li { border-left: 3px solid #e6dfcf; padding: .2rem .5rem; margin-bottom: .4rem; }
        .elf-log li span { display: flex; gap: .4rem; align-items: baseline; }
        .elf-log time { color: #8a9a92; font-size: .7rem; margin-left: auto; }
        .elf-log-call { border-color: #f2c14e !important; }
        .elf-log-result { border-color: #0b6e4f !important; }
        .elf-log-error { border-color: #c8102e !important; }
        .elf-empty { color: #5b6b63; background: #fff; border: 1px dashed #c9bfa8; padding: .8rem; border-radius: 10px; }
        .elf-close { position: absolute; right: .6rem; top: .55rem; background: none; border: 1px solid rgb(255 255 255 / .5); border-radius: 999px; color: #fff; font: 600 .8rem system-ui, sans-serif; padding: .2rem .6rem; cursor: pointer; }
        .elf-head h2 { padding-right: 4.5rem; }
      </style>
      <aside class="elf-drawer" aria-label="Elf Panel">
        <div class="elf-head">
          <h2>🧝 Elf Panel: Santa's Helper's view</h2>
          <button class="elf-close" aria-label="Hide the Elf Panel">Hide ⇥</button>
          <div class="elf-mode ${mode}">${mode === 'native'
            ? '✅ Real WebMCP detected in this browser. Agents & the Inspector extension see these tools too.'
            : '🧪 Simulated WebMCP (enable chrome://flags/#enable-webmcp-testing for the real thing).'}</div>
        </div>
        <div class="elf-body">
          <h3>Tools on this page</h3>
          <div class="elf-list"></div>
          <h3>Santa's Helper activity</h3>
          <ul class="elf-log"></ul>
        </div>
      </aside>
      <button class="elf-toggle" aria-expanded="false">🧝 Elf Panel <b class="elf-count">0</b></button>`;
    document.body.append(root);
    listEl = root.querySelector('.elf-list');
    logEl = root.querySelector('.elf-log');
    countEl = root.querySelector('.elf-count');

    const toggle = root.querySelector('.elf-toggle');
    const setOpen = (v) => {
      open = v;
      root.classList.toggle('open', v);
      document.documentElement.classList.toggle('elf-docked', v);
      toggle.setAttribute('aria-expanded', v);
      try { localStorage.setItem('elf-panel-docked', v ? '1' : '0'); } catch {}
    };
    toggle.addEventListener('click', () => setOpen(!open));
    root.querySelector('.elf-close').addEventListener('click', () => setOpen(false));
    // Docked (split screen) by default; remembers if you hide it.
    let startOpen = true;
    try { startOpen = localStorage.getItem('elf-panel-docked') !== '0'; } catch {}
    setOpen(startOpen);

    listEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = e.target.closest('.elf-tool').dataset.name;
      const t = tools.get(name);
      const input = readCallForm(e.target, describe(t).inputSchema);
      try { await invoke(name, input); } catch { /* already logged */ }
    });

    render();
    renderLog();
    scanForms();
    new MutationObserver(scanForms).observe(document.body, {
      subtree: true, childList: true, attributes: true,
      attributeFilter: ['toolname', 'tooldescription', 'toolautosubmit', 'toolparamdescription'],
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  // Handy in the DevTools console: elf.tools(), elf.call('search-toys', { query: 'puffin' })
  window.elf = {
    mode,
    tools: () => [...tools.values()].map(describe),
    call: invoke,
  };
})();
