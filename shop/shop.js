// 🎄 The North Pole Toy Shop, Dublin Branch
// This is the "normal" web app that humans (elves) use. It knows nothing about
// AI agents. In the workshop you'll expose these same functions to Santa's
// Helper through WebMCP in webmcp.js, no duplicated business logic.

import { toys, categories } from './toys.js';

export { toys, categories };

// ---------------------------------------------------------------------------
// Business logic (shared by humans and agents)
// ---------------------------------------------------------------------------

export function findToy(id) {
  return toys.find((t) => t.id === id);
}

export function searchToys({ query = '', maxPrice, age, category } = {}) {
  const q = String(query).trim().toLowerCase();
  return toys.filter((t) => {
    if (q && !`${t.name} ${t.description} ${t.category}`.toLowerCase().includes(q)) return false;
    if (maxPrice != null && t.price > Number(maxPrice)) return false;
    if (age != null && (Number(age) < t.minAge || Number(age) > t.maxAge)) return false;
    if (category && t.category !== category) return false;
    return true;
  });
}

const sack = new Map(); // toyId -> quantity
const sackListeners = new Set();

export function getSack() {
  const items = [...sack].map(([id, quantity]) => {
    const toy = findToy(id);
    return { id, name: toy.name, image: toy.image, price: toy.price, quantity };
  });
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items, itemCount: items.reduce((n, i) => n + i.quantity, 0), total: round(total) };
}

export function onSackChange(listener) {
  sackListeners.add(listener);
  listener(getSack());
  return () => sackListeners.delete(listener);
}

/**
 * Adds a toy to the sack. Resolves *after* the UI has updated, so whoever
 * called it (a human click or an agent) sees a consistent page.
 */
export async function addToSack(toyId, quantity = 1) {
  const toy = findToy(toyId);
  if (!toy) throw new Error(`No toy with id "${toyId}"`);
  const current = sack.get(toyId) ?? 0;
  if (current + quantity > toy.stock) {
    throw new Error(`Only ${toy.stock} ${toy.name} left in the workshop`);
  }
  sack.set(toyId, current + quantity);
  await renderSack({ bounce: toyId });
  toast(`${toy.name} ×${quantity} added to the sack`, toy.image);
  return getSack();
}

export async function removeFromSack(toyId) {
  sack.delete(toyId);
  await renderSack();
  return getSack();
}

/**
 * Sends the sack to the sleigh. ALWAYS asks the human first, using our own
 * in-page dialog, no matter who asked for checkout.
 */
export async function checkout() {
  const { items, total } = getSack();
  if (!items.length) return { status: 'empty', message: 'The sack is empty.' };
  const confirmed = await confirmDialog(
    `Send ${items.length} kind(s) of toy to the sleigh for €${total.toFixed(2)}?`
  );
  if (!confirmed) return { status: 'cancelled', message: 'The elf in charge said "not yet".' };
  const orderNumber = `SLEIGH-${Math.floor(1000 + Math.random() * 9000)}`;
  sack.clear();
  await renderSack();
  toast(`🛷 Sleigh loaded! Order ${orderNumber}`);
  launchSleigh();
  return { status: 'sent', orderNumber, total };
}

export async function sendLetter({ childName, age, county, wish }) {
  // Pretend to post it up the chimney.
  await new Promise((r) => setTimeout(r, 400));
  const reply = `Dear ${childName}, Daidí na Nollag has your letter from Co. ${county}. ` +
    `Wishing for "${wish}" at age ${age}, noted! Be good! 🎅`;
  document.querySelector('#letter-reply').textContent = reply;
  toast('✉️ Letter sent up the chimney!');
  return { status: 'delivered', reply };
}

const round = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// Human UI
// ---------------------------------------------------------------------------

const grid = document.querySelector('#toy-grid');
const sackList = document.querySelector('#sack-items');
const sackTotal = document.querySelector('#sack-total');
const sackCount = document.querySelector('#sack-count');
const checkoutBtn = document.querySelector('#checkout-btn');

function renderToys(list) {
  grid.innerHTML = '';
  if (!list.length) {
    grid.innerHTML = '<p class="empty">No toys found, the elves are still making them! 🧝</p>';
    return;
  }
  for (const toy of list) {
    const card = document.createElement('article');
    card.className = 'toy';
    card.innerHTML = `
      <img class="toy-img" src="${toy.image}" alt="" width="128" height="128" loading="lazy">
      <h3>${toy.name}</h3>
      <p class="toy-desc">${toy.description}</p>
      <p class="toy-meta"><span class="tag">${toy.category}</span> Ages ${toy.minAge}${toy.maxAge >= 99 ? '+' : `–${toy.maxAge}`}</p>
      <div class="toy-buy">
        <strong>€${toy.price.toFixed(2)}</strong>
        <button type="button" data-add="${toy.id}">Add to sack</button>
      </div>`;
    grid.append(card);
  }
}

async function renderSack({ bounce } = {}) {
  const { items, itemCount, total } = getSack();
  sackList.innerHTML = items.length
    ? items.map((i) => `
        <li>
          <span class="sack-line"><img src="${i.image}" alt="" width="32" height="32"> ${i.name} ×${i.quantity}</span>
          <span>€${(i.price * i.quantity).toFixed(2)}
            <button type="button" class="link" data-remove="${i.id}" aria-label="Remove ${i.name}">✕</button>
          </span>
        </li>`).join('')
    : '<li class="empty">Your sack is empty</li>';
  sackTotal.textContent = `€${total.toFixed(2)}`;
  sackCount.textContent = itemCount;
  checkoutBtn.disabled = !items.length;
  if (bounce) {
    const sackEl = document.querySelector('#sack');
    sackEl.classList.remove('bounce');
    void sackEl.offsetWidth;
    sackEl.classList.add('bounce');
  }
  sackListeners.forEach((l) => l(getSack()));
  // Wait for the browser to paint, so callers resolve after the UI updated.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

function toast(message, image) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  if (image) {
    const img = new Image(28, 28);
    img.src = image;
    img.alt = '';
    el.prepend(img);
  }
  document.querySelector('#toasts').append(el);
  setTimeout(() => el.remove(), 3200);
}

function confirmDialog(message) {
  const dialog = document.querySelector('#confirm-dialog');
  dialog.querySelector('p').textContent = message;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
  });
}

function launchSleigh() {
  const sleigh = document.createElement('div');
  sleigh.className = 'sleigh';
  sleigh.textContent = '🛷🦌🦌🦌';
  document.body.append(sleigh);
  setTimeout(() => sleigh.remove(), 4000);
}

// Category dropdown
const categorySelect = document.querySelector('#filter-category');
for (const c of categories) categorySelect.add(new Option(c, c));

// Human search form
const searchForm = document.querySelector('#search-form');
searchForm.addEventListener('input', runHumanSearch);
searchForm.addEventListener('submit', (e) => { e.preventDefault(); runHumanSearch(); });
function runHumanSearch() {
  const data = new FormData(searchForm);
  renderToys(searchToys({
    query: data.get('query'),
    maxPrice: data.get('maxPrice') || undefined,
    age: data.get('age') || undefined,
    category: data.get('category') || undefined,
  }));
}

grid.addEventListener('click', (e) => {
  const id = e.target.closest('[data-add]')?.dataset.add;
  if (id) addToSack(id).catch((err) => toast(`❌ ${err.message}`));
});
sackList.addEventListener('click', (e) => {
  const id = e.target.closest('[data-remove]')?.dataset.remove;
  if (id) removeFromSack(id);
});
checkoutBtn.addEventListener('click', () => checkout());

// Letter to Santa, works for humans today. In Step 4 you'll make it a
// declarative WebMCP tool just by adding attributes in index.html.
const letterForm = document.querySelector('#letter-form');
letterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(letterForm));
  const result = sendLetter(data);
  result.then(clearLetterForm);

  // 🎁 Step 4: when Santa's Helper filled in this form, `event.agentInvoked`
  // is true and we hand the result straight back to the agent.
  if (event.agentInvoked) {
    event.respondWith(result);
  }
});

// Empty the letter once it's up the chimney. We clear the fields by hand:
// form.reset() would tell WebMCP the agent's request was cancelled.
function clearLetterForm() {
  for (const field of letterForm.elements) {
    if (field.tagName === 'SELECT') {
      field.value = [...field.options].find((o) => o.defaultSelected)?.value ?? '';
    } else if (field.name) {
      field.value = '';
    }
  }
}

renderToys(toys);
renderSack();
