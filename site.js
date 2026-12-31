/* Wraxall stock site. Stock comes from stock.js, exported from the inventory app. */

// Shown on every piece if you fill it in, e.g. 'mailto:hello@example.com' or 'https://instagram.com/yourname'
const CONTACT = '';
// Reference numbers to keep off the site even if they're in stock.js
const HIDE = ['W0002', 'W0006', 'W0019', 'W0029', 'W0044', 'W0067'];   // sold or pending on 30 Dec 2026

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const money = n => '$' + (Number.isInteger(+n) ? +n : (+n).toFixed(2));

/* ---- tidy the raw records ---- */
const TYPES = [
  ['Tees', /^t-?shirt/i], ['Shirts', /^(shirt|flannel)/i], ['Sweats & knits', /^(hoodie|sweatshirt|fleece|knitwear)/i],
  ['Jackets & vests', /^(jacket|vest)/i], ['Pants & jeans', /^(pants|jeans|overalls|track)/i], ['Shorts', /^shorts/i], ['Hats', /^(hat|cap|beanie)/i]];
const BRANDS = {'abercrombie and fitch': 'Abercrombie & Fitch', 'ecko unltd.': 'Ecko Unltd.', 'eckō unltd.': 'Ecko Unltd.', 'marc ecko': 'Ecko Unltd.',
  'stussy': 'Stüssy', 'quiksilver': 'Quiksilver', 'polo by ralph lauren': 'Polo Ralph Lauren', 'uniqlo': 'Uniqlo', 'gildan': 'Gildan',
  'fishbone': 'Fishbone', 'pyra': 'Pyra', 'poets': 'Poets', 'jerzees': 'Jerzees', 'empyre': 'Empyre', 'classic': '', 'unbranded': '', 'heavy weight': '',
  'lululemon': 'lululemon', 'adidas': 'adidas', 'new balance': 'New Balance', 'fila': 'Fila', 'nike': 'Nike', 'xlarge': 'XLarge', 'nrl': 'NRL', 'team nrl': 'NRL', 'nba': 'NBA', 'mtv': 'MTV', 'genuine dickies': 'Dickies', 'aeropostale': 'Aéropostale'};
const title = s => s.toLowerCase().replace(/(^|[\s&-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
function brandOf(b) {
  b = (b || '').trim(); const k = b.toLowerCase();
  if (k in BRANDS) return BRANDS[k];
  return b === b.toUpperCase() || b === k ? title(b) : b;
}
const LETTERS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];
/* [label shown, filter key, group] */
function sizeOf(raw, type) {
  const s = (raw || '').trim(), u = s.toUpperCase();
  if (!s) return ['', '', ''];
  if (/^(ONE SIZE|ADJUSTABLE|OS\b)/.test(u)) return ['One size', 'One size', 'Other'];
  const w = u.match(/^W?(\d{2})(?:\s*(?:X|L)\s*L?(\d{2}))?$/);
  if (w && +w[1] >= 24 && /Pants|Shorts/.test(type)) return [w[2] ? w[1] + '×' + w[2] : 'W' + w[1], w[1], 'Waist'];
  const map = {SMALL: 'S', MEDIUM: 'M', LARGE: 'L', 'XX-LARGE': 'XXL', '2XL': 'XXL', '2X': 'XXL', '2XL PLUS': 'XXL', '1X': 'XL', XXXL: '3XL', G: 'L', LT: 'L', 'L TALL': 'L', XLT: 'XL', 'M/M': 'M', 'S/P': 'S', 'L (12-14)': 'L'};
  const k = map[u] || u;
  if (LETTERS.includes(k)) return [({G: 'L', LARGE: 'L', 'XX-LARGE': 'XXL', '2XL': 'XXL', XXXL: '3XL', 'M/M': 'M', 'S/P': 'S', LT: 'L Tall', XLT: 'XL Tall'})[u] || s, k, 'Letter'];
  return [s, s, 'Other'];
}
const items = (window.STOCK?.items || []).filter(p => p.photos?.length && !HIDE.includes(p.sku)).map(p => {
  const type = (TYPES.find(([, r]) => r.test(p.cat || '')) || ['Other'])[0], [size, sk, sg] = sizeOf(p.size, type), brand = brandOf(p.brand);
  const name = p.title.replace(/\s+/g, ' ').trim();
  // some older descriptions end with the bag number on its own line
  const desc = (p.desc || '').split('\n').filter(l => !/^\s*W-?\d{2,4}\s*$/i.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return {...p, name, desc, type, size, sk, sg, brand, hay: [name, brand, p.brand, p.cat, type, p.colour, p.size, size, p.era, p.fabric, p.sku, desc].join(' ').toLowerCase()};
});

/* ---- filters, kept in the address so a filtered view can be shared ---- */
const F = {q: '', type: '', brand: '', price: '', sort: 'new', sizes: new Set()};
function readUrl() {
  const u = new URLSearchParams(location.search);
  for (const k of ['q', 'type', 'brand', 'price']) F[k] = u.get(k) || '';
  F.sort = u.get('sort') || 'new'; F.sizes = new Set((u.get('size') || '').split(',').filter(Boolean));
}
function writeUrl() {
  const u = new URLSearchParams();
  for (const k of ['q', 'type', 'brand', 'price']) if (F[k]) u.set(k, F[k]);
  if (F.sort !== 'new') u.set('sort', F.sort); if (F.sizes.size) u.set('size', [...F.sizes].join(','));
  const s = u.toString();
  try { history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash) } catch (e) {}
}
function match(p, skip) {
  if (F.type && skip !== 'type' && p.type !== F.type) return false;
  if (F.brand && skip !== 'brand' && p.brand !== F.brand) return false;
  if (F.sizes.size && skip !== 'size' && !F.sizes.has(p.sk)) return false;
  if (F.price) { const [a, b] = F.price.split('-').map(Number); if (p.price < a || p.price >= b) return false }
  return F.q.toLowerCase().split(/\s+/).filter(Boolean).every(w => p.hay.includes(w) || (w === 'tshirt' && p.type === 'Tees'));
}
const press = (v, on, label) => '<button data-v="' + esc(v) + '" aria-pressed="' + on + '"><span>' + esc(label) + '</span></button>';

function render() {
  const list = items.filter(p => match(p));
  list.sort(F.sort === 'lo' ? (a, b) => a.price - b.price : F.sort === 'hi' ? (a, b) => b.price - a.price : (a, b) => b.added - a.added);

  const types = TYPES.map(t => t[0]).concat('Other').filter(t => items.some(p => p.type === t));
  $('types').innerHTML = press('', !F.type, 'All') + types.map(t => press(t, F.type === t, t)).join('');

  const pool = items.filter(p => match(p, 'size')), keys = g => [...new Set(pool.concat(items.filter(p => F.sizes.has(p.sk))).filter(p => p.sg === g).map(p => p.sk))];
  const rows = [['Letter', 'Size', keys('Letter').sort((a, b) => LETTERS.indexOf(a) - LETTERS.indexOf(b))], ['Waist', 'Waist (inches)', keys('Waist').sort((a, b) => a - b)], ['Other', 'Other', keys('Other').sort((a, b) => a.localeCompare(b, 'en', {numeric: true}))]];
  $('sizes').innerHTML = rows.filter(r => r[2].length).map(r => '<p>' + r[1] + '</p><div>' + r[2].map(k => press(k, F.sizes.has(k), k)).join('') + '</div>').join('') || '<p>No sizes to choose from</p>';
  $('sizeBtn').textContent = F.sizes.size ? 'Size: ' + [...F.sizes].join(', ') : 'Size'; $('sizeBtn').className = F.sizes.size ? 'on' : '';

  const n = {}; items.filter(p => match(p, 'brand')).forEach(p => p.brand && (n[p.brand] = (n[p.brand] || 0) + 1)); if (F.brand) n[F.brand] ||= 0;
  $('brand').innerHTML = '<option value="">All brands</option>' + Object.keys(n).sort((a, b) => a.localeCompare(b, 'en', {sensitivity: 'base'})).map(b => '<option value="' + esc(b) + '">' + esc(b) + ' (' + n[b] + ')</option>').join('');
  $('brand').value = F.brand; $('price').value = F.price; $('sort').value = F.sort; if ($('q').value !== F.q) $('q').value = F.q;
  $('brand').className = F.brand ? 'on' : ''; $('price').className = F.price ? 'on' : '';

  $('count').textContent = list.length + (list.length === 1 ? ' piece' : ' pieces');
  $('clear').hidden = !(F.q || F.type || F.brand || F.price || F.sizes.size); $('none').hidden = !!list.length;
  $('grid').innerHTML = list.map((p, i) => '<li><a href="#' + esc(p.sku) + '"><img src="thumbs/' + esc(p.photos[0]) + '.jpg" alt="" width="640" height="640"' + (i > 7 ? ' loading="lazy"' : '') + ' decoding="async"><p class="t">' + esc(p.name) + '</p><p class="m"><b>' + money(p.price) + '</b><span>' + esc(p.size) + '</span></p></a></li>').join('');
  writeUrl();
}

/* ---- one piece ---- */
const dlg = $('item'); let fromGrid = false;
function route() {
  const p = items.find(p => p.sku === decodeURIComponent(location.hash.slice(1)));
  if (!p) { if (dlg.open) dlg.close(); document.title = 'Wraxall: vintage clothing'; return }
  const row = (k, v, c) => v ? '<div><dt>' + k + '</dt><dd' + (c ? ' class="' + c + '"' : '') + '>' + esc(v) + '</dd></div>' : '';
  const links = Object.entries(p.links || {}).filter(([, u]) => /^https:\/\//.test(u));
  dlg.innerHTML = '<button class="x">Close</button><div class="sheet"><div class="pics">' + p.photos.map((f, i) => '<img src="photos/' + esc(f) + '.jpg" alt="' + esc(p.name) + ', photo ' + (i + 1) + ' of ' + p.photos.length + '"' + (i ? ' loading="lazy"' : '') + '>').join('') + '</div><div class="info"><h2 id="it">' + esc(p.name) + '</h2><p class="pr">' + money(p.price) + '</p>'
    + (links.length || CONTACT ? '<div class="buy">' + (CONTACT ? '<a href="' + esc(CONTACT) + '">Ask about this piece</a>' : '') + links.map(([m, u]) => '<a href="' + esc(u) + '" target="_blank" rel="noopener">Buy on ' + esc(m) + '</a>').join('') + '</div>' : '')
    + '<p class="d">' + esc(p.desc) + '</p><dl>' + row('Size', p.size) + row('Condition', p.cond, p.cond === 'New with tags' ? 'new' : '') + row('Flaws', p.flaws, 'fl') + row('Brand', p.brand) + row('Colour', p.colour) + row('Fabric', p.fabric) + row('Made in', p.madeIn) + row('Era', p.era) + '</dl><p class="ref">Ref ' + esc(p.sku) + '</p></div></div>';
  document.title = p.name + ' | Wraxall';
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
function shut() { if (fromGrid) { fromGrid = false; history.back() } else { history.replaceState(null, '', location.pathname + location.search); route() } }
dlg.addEventListener('click', e => { if (e.target.closest('.x')) shut() });
dlg.addEventListener('cancel', e => { e.preventDefault(); shut() });
$('grid').addEventListener('click', e => { if (e.target.closest('a')) fromGrid = true });
addEventListener('hashchange', route);

/* ---- controls ---- */
$('q').addEventListener('input', e => { F.q = e.target.value; render() });
$('types').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; F.type = b.dataset.v; F.sizes.clear(); render(); [...$('types').children].find(x => x.dataset.v === F.type)?.focus({preventScroll: true}) });
for (const k of ['brand', 'price', 'sort']) $(k).addEventListener('change', e => { F[k] = e.target.value; render() });
const pop = on => { $('sizes').hidden = !on; $('sizeBtn').setAttribute('aria-expanded', on) };
$('sizeBtn').addEventListener('click', () => pop($('sizes').hidden));
$('sizes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v; F.sizes.has(v) ? F.sizes.delete(v) : F.sizes.add(v); render(); [...$('sizes').querySelectorAll('button')].find(x => x.dataset.v === v)?.focus() });
document.addEventListener('click', e => { if (e.target.isConnected && !e.target.closest('.pop')) pop(false) });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('sizes').hidden) { pop(false); $('sizeBtn').focus() } });
$('clear').addEventListener('click', () => { Object.assign(F, {q: '', type: '', brand: '', price: ''}); F.sizes.clear(); render() });
$('home').addEventListener('click', e => { e.preventDefault(); F.sort = 'new'; $('clear').click(); scrollTo(0, 0) });

readUrl(); render(); route();
