/* Result pages and favourites: the address holds the filter, the order and the view, so Back and shared links work. */
(() => {
'use strict';
const { $, $$, t, nf, money, clean, match, fill, favGet, leaf, tiles, script, css, ROOT } = window.cv, D = document, box = $('[data-results]'); if (!box || !window.CV) return;
const isFav = 'favs' in box.dataset, PAGE = 12, cards = $('[data-cards]', box), byId = new Map($$('.card', cards).map((c) => [c.dataset.id, c])), pos = new Map(CV.L.map((o, i) => [o.i, i])), map = $('[data-rmap]', box), sortSel = $('[data-sort]', box);
const VIEWS = ['griglia', 'lista', 'mappa'], it = new Intl.Collator('it');
const KEY = { prezzo: (o) => o.p, mq: (o) => o.q, data: (o) => o.d, loc: (o) => o.l || null, cam: (o) => o.k || null, com: (o) => CV.com[o.m], zona: (o) => o.z ? CV.zon[o.z][0] : null, tip: (o) => CV.tip[o.t] };
let q, sort, view, list = [], shown = PAGE, lmap, layer;

function read() { const u = new URLSearchParams(location.search); q = clean(u); sort = u.get('ordineImmobili') || ''; if (!KEY[sort.replace(/(MAG|MIN)$/, '')]) sort = ''; view = VIEWS.includes(u.get('vistaElenco')) ? u.get('vistaElenco') : 'griglia'; shown = Math.max(PAGE, history.state?.n || 0); }
function url() { const u = isFav ? new URLSearchParams() : new URLSearchParams(q); if (sort) u.set('ordineImmobili', sort); if (view !== 'griglia') u.set('vistaElenco', view); const s = u.toString(); return location.pathname + (s ? '?' + s : ''); }
function order(a) {                                                          // MAG = from the biggest, MIN = from the smallest; missing values stay last, equal values keep the old order
  if (!sort) return a; const f = KEY[sort.slice(0, -3)], s = sort.endsWith('MAG') ? -1 : 1;
  return a.sort((x, y) => { const p = f(x), r = f(y); if (p === null || r === null) return (p === null) - (r === null) || pos.get(x.i) - pos.get(y.i); return s * (typeof p === 'string' ? it.compare(p, r) : p - r) || pos.get(x.i) - pos.get(y.i); });
}
function chips() {
  const c = $('[data-chips]', box), E = []; const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]), add = (k, v, s) => E.push(`<button type="button" data-k="${k}" data-v="${esc(v)}" aria-label="${t('Togli filtro')}: ${esc(s)}">${esc(s)}<svg class="i" aria-hidden="true"><use href="#i-x"/></svg></button>`);
  if (q.get('Codice')) add('Codice', '', t('Codice') + ' ' + q.get('Codice'));
  q.getAll('Comune[]').forEach((v) => CV.com[v] && add('Comune[]', v, CV.com[v])); q.getAll('Zona[]').forEach((v) => CV.zon[v] && add('Zona[]', v, t(CV.zon[v][0]))); q.getAll('Tipologia[]').forEach((v) => CV.tip[v] && add('Tipologia[]', v, t(CV.tip[v])));
  const rng = (a, b, lab, f) => { const x = q.get(a), y = q.get(b); if (x && y) add(a + ',' + b, '', `${f(x)} – ${f(y)}`); else if (x) add(a, '', `${lab} ${t('da')} ${f(x)}`); else if (y) add(b, '', `${lab} ${t('fino a')} ${f(y)}`); }; rng('Prezzo_da', 'Prezzo_a', t('Prezzo'), money); rng('Totale_mq_da', 'Totale_mq_a', '', (n) => nf(n) + (cv.lang() === 'it' ? ' mq' : ' m²'));
  [['Locali_da', t('locali')], ['Camere_da', t('camere')], ['Bagni_da', t('bagni')]].forEach(([k, s]) => { const v = q.get(k); if (v) add(k, '', (v[0] === '>' ? '> ' + v.slice(1) : v + '+') + ' ' + s); });
  Object.keys(cv.FLAGS).forEach((k) => { if (q.get(k)) add(k, '', $(`.sform input[name="${k}"]`).closest('.ck').querySelector('.ck-t').textContent); });
  c.hidden = !E.length; c.innerHTML = E.length ? E.join('') + `<button type="button" class="cl" data-k="*">${t('Azzera filtri')}</button>` : ''; const b = $('[data-filc]', box); if (b) { b.hidden = !E.length; b.textContent = E.length; }
}
function render() {
  const f = isFav ? favGet() : null, m = isFav ? (o) => f.includes(o.i) : match(q); list = order(CV.L.filter(m)); if (isFav && !sort) list.sort((a, b) => f.indexOf(a.i) - f.indexOf(b.i));
  const grid = view !== 'mappa', n = Math.min(shown, list.length), in_ = new Set(list.slice(0, n).map((o) => o.i)), fr = D.createDocumentFragment(); list.forEach((o) => fr.append(byId.get(o.i))); cards.prepend(fr); byId.forEach((c, i) => { c.hidden = !in_.has(i); });
  cards.className = 'cards' + (view === 'lista' ? ' lista' : ''); cards.hidden = !grid || !list.length; map.hidden = grid || !list.length; $('[data-empty]', box).hidden = list.length > 0; $('[data-n-tot]', box).textContent = list.length;
  const more = $('[data-morew]', box); more.hidden = !grid || n >= list.length; $('[data-shown]', box).textContent = `${n} / ${list.length}`; box.classList.toggle('none', !list.length);
  sortSel.value = sort; $$('[data-view]', box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view))); chips(); if (!grid && list.length) pins(); box.dataset.ready = list.length;
  try { sessionStorage.cv_back = isFav ? '' : location.href; } catch {}
}
async function pins() {
  await leaf(); if (!L.markerClusterGroup) { await css(ROOT + 'assets/leaflet/MarkerCluster.css'); await script(ROOT + 'assets/leaflet/leaflet.markercluster.js'); } if (map.hidden) return;
  if (!lmap) { lmap = L.map(map, { scrollWheelZoom: true, zoomControl: false, attributionControl: true }); L.control.zoom({ position: 'bottomright' }).addTo(lmap); tiles(lmap); }
  layer?.remove(); layer = L.markerClusterGroup({ maxClusterRadius: 46, showCoverageOnHover: false, iconCreateFunction: (c) => L.divIcon({ html: `<span class="clu">${c.getChildCount()}</span>`, className: '', iconSize: [46, 46] }) }); const g = list.filter((o) => o.g);
  g.forEach((o) => { const c = byId.get(o.i), m = L.marker(o.g, { icon: L.divIcon({ html: `<span class="pin">${money(o.p)}</span>`, className: '', iconSize: [0, 0] }), title: o.c, alt: o.c }); m.bindPopup(() => `<a class="pp" href="${ROOT}${o.s}/">${o.h ? `<img src="${ROOT}img/${o.i}/${String(o.h).padStart(2, '0')}-640.avif" alt="">` : ''}<span>${$('.card-t', c).textContent}</span><b>${money(o.p)}<small>${o.c}</small></b></a>`, { minWidth: 250, maxWidth: 250, offset: [0, -24] }); layer.addLayer(m); });
  lmap.addLayer(layer); lmap.invalidateSize(); if (g.length) lmap.fitBounds(L.latLngBounds(g.map((o) => o.g)), { padding: [46, 46], maxZoom: 15, animate: false }); map.dataset.pins = g.length;
}
function apply(push) { if (push) { shown = PAGE; history.pushState({ n: shown }, '', url()); } else history.replaceState({ n: shown }, '', url()); render(); }

if (!isFav) {
  D.addEventListener('cv:search', (ev) => { ev.preventDefault(); q = ev.detail; if (q.get('Motivazione[]') === '1' && [...q.keys()].length === 1) q.delete('Motivazione[]'); apply(true); if (box.getBoundingClientRect().top < 0 || innerWidth <= 1080) box.scrollIntoView({ block: 'start' }); });
  D.addEventListener('cv:reset', () => { if (innerWidth > 1080) { q = new URLSearchParams(); apply(true); } });
  box.addEventListener('click', (ev) => {
    const c = ev.target.closest('[data-chips] button'), all = ev.target.closest('[data-reset-all]'); if (!c && !all) return;
    if (all || c.dataset.k === '*') q = new URLSearchParams(); else if (c.dataset.v) { const k = c.dataset.k, r = q.getAll(k).filter((v) => v !== c.dataset.v); q.delete(k); r.forEach((v) => q.append(k, v)); if (k === 'Comune[]') { const z = q.getAll('Zona[]').filter((v) => r.includes(String(CV.zon[v]?.[1]))); q.delete('Zona[]'); z.forEach((v) => q.append('Zona[]', v)); } } else c.dataset.k.split(',').forEach((k) => q.delete(k));
    fill(q); apply(true);
  });
} else D.addEventListener('cv:fav', render);
sortSel.addEventListener('change', () => { sort = sortSel.value; apply(false); });
$$('[data-view]', box).forEach((b) => b.addEventListener('click', () => { view = b.dataset.view; apply(false); }));
$('[data-moreb]', box).addEventListener('click', () => { const i = Math.min(shown, list.length); shown += PAGE; history.replaceState({ n: shown }, '', url()); render(); $('a', byId.get(list[i].i)).focus({ preventScroll: true }); });
addEventListener('popstate', () => { read(); if (!isFav) fill(q); render(); });
addEventListener('pageshow', (e) => { if (e.persisted) { cv.favs(); if (isFav) render(); } });
D.addEventListener('cv:lang', () => { if (!isFav) fill(q); render(); });
read(); if (!isFav) fill(q); render();
})();
