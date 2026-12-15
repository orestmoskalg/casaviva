/* CasaViva: everything the pages share - languages, menu, search form, favourites, contact form, slider. No libraries. */
(() => {
'use strict';
const D = document, H = D.documentElement, ROOT = H.dataset.root || '', $ = (s, e = D) => e.querySelector(s), $$ = (s, e = D) => [...e.querySelectorAll(s)];
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const script = (src) => new Promise((ok, no) => { const s = D.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; D.head.append(s); });
const css = (href) => new Promise((ok) => { const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = ok; D.head.append(l); });

/* ---------- languages: the Italian text is the key */
let lang = H.lang === 'en' || H.lang === 'de' ? H.lang : 'it';
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const t = (k) => { if (lang === 'it') return k; const v = (window.CV_I18N || {})[k]; return v ? v[lang === 'en' ? 0 : 1] : k; };
const nf = (n) => Number(n).toLocaleString(lang === 'en' ? 'en-GB' : 'it-IT', { useGrouping: 'always' });
const money = (n) => '€ ' + nf(n);
const day = (v) => { v = String(v); const d = new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6)); return lang === 'en' ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : lang === 'de' ? d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
const figures = (s) => lang === 'it' ? s : (lang === 'en' ? s.replace(/(\d)\.(?=\d{3}\b)/g, '$1,').replace(/(\d),(\d\d)\b(?!\d)/g, '$1.$2') : s).replace(/\bmq\b/g, 'm²').replace(/\b(mc|metri cubi)\b/g, 'm³');
function paint(root = D) {
  $$('[data-t]', root).forEach((e) => { e._it ??= norm(e.innerHTML); const v = t(e._it); if (norm(e.innerHTML) !== v) e.innerHTML = v; });
  $$('[data-ta]', root).forEach((e) => { e._ta ??= Object.fromEntries(e.dataset.ta.split(',').map((a) => [a, e.getAttribute(a)])); for (const a in e._ta) e.setAttribute(a, t(e._ta[a])); });
  $$('[data-l]', root).forEach((e) => { e._it ??= e.textContent; e.textContent = lang === 'it' ? e._it : 'in'; });
  $$('[data-p]', root).forEach((e) => { e.textContent = money(e.dataset.p); });
  $$('[data-d]', root).forEach((e) => { e.textContent = day(e.dataset.d); });
  $$('[data-n]', root).forEach((e) => { e._n ??= e.textContent; e.textContent = figures(e._n); });
  $$('[data-tv]', root).forEach((e) => { e._tv ??= norm(e.defaultValue); if (!e._dirty) e.value = t(e._tv); });
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
}
async function setLang(l) {
  if (l !== 'it' && !window.CV_I18N) { try { await script(H.dataset.i18n); } catch { l = 'it'; } }
  lang = l; H.lang = l; store.set('cv_lang', l); paint(); H.classList.remove('tr'); labels(); favs(); D.dispatchEvent(new CustomEvent('cv:lang'));
}
$$('textarea[data-tv]').forEach((e) => e.addEventListener('input', () => { e._dirty = true; }));
D.addEventListener('click', (ev) => { const b = ev.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });

/* ---------- small things */
const toastBox = $('[data-toast]'); let toastT;
function toast(html) { toastBox.innerHTML = html; toastBox.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastBox.classList.remove('on'), 3200); }
$('[data-preclose]')?.addEventListener('click', () => { H.classList.add('nopre'); store.set('cv_pre', '1'); });
if (!still && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.wel > *, .vet .sh, .chi-g > *, .srv > *, .cs > *, .cs2 > *, .sv li, .cta .w, .sim > h2').forEach((e) => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('rv'); io.observe(e); } });
}

/* ---------- overlays: menu and search keep the focus inside and give it back */
let opener = null;
const trap = (box) => (ev) => {
  if (ev.key !== 'Tab') return; const f = $$('a[href],button,input,select,textarea', box).filter((e) => !e.disabled && e.offsetParent !== null); if (!f.length) return;
  const a = f[0], z = f[f.length - 1]; if (ev.shiftKey && D.activeElement === a) { z.focus(); ev.preventDefault(); } else if (!ev.shiftKey && D.activeElement === z) { a.focus(); ev.preventDefault(); }
};
const menu = $('#menu'), panel = $('#cerca'), shade = $('[data-shade]'), narrow = matchMedia('(max-width:1080px)');
function menuTo(on) { if (menu.hidden === !on) return; menu.hidden = !on; H.classList.toggle('menu-on', on); $$('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', String(on))); if (on) $('a', menu).focus({ preventScroll: true }); else opener?.focus({ preventScroll: true }); }
$$('[data-menu]').forEach((b) => b.addEventListener('click', () => { const on = menu.hidden; if (on) { searchTo(false); opener = b; } menuTo(on); }));
menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') menuTo(false); else trap(menu)(e); });
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menuTo(false); });
const inl = panel?.classList.contains('inl');
function searchTo(on) {
  if (!panel || panel.classList.contains('open') === on) return;
  if (on && inl && !narrow.matches) { panel.scrollIntoView({ block: 'center' }); $('input', panel).focus({ preventScroll: true }); return; }
  panel.classList.toggle('open', on); H.classList.toggle('srch-on', on); if (shade) shade.hidden = !on;
  if (on) { need().then(count); if (narrow.matches) panel.scrollTop = 0; setTimeout(() => $(narrow.matches ? '[data-close]' : 'input', panel).focus({ preventScroll: true }), 80); } else { closeMs(); opener?.focus({ preventScroll: true }); }
}
$$('[data-search]').forEach((b) => b.addEventListener('click', () => { menuTo(false); opener = b; searchTo(true); }));
$('[data-close]', panel || D)?.addEventListener('click', () => searchTo(false)); shade?.addEventListener('click', () => searchTo(false));
if (panel) D.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if ($('.ms-b[aria-expanded=true]', panel) && !narrow.matches) { const b = $('.ms-b[aria-expanded=true]', panel); closeMs(); b.focus(); } else searchTo(false); } else if (panel.classList.contains('open')) trap(panel)(e); });
narrow.addEventListener('change', () => { searchTo(false); menuTo(false); });

/* ---------- search: one filter for the form, the counter and the result pages */
const form = $('.sform');
let dataP; const need = () => window.CV ? Promise.resolve(window.CV) : (dataP ??= script(H.dataset.data).then(() => window.CV));
const digits = (v) => { const n = parseInt(String(v || '').replace(/[^\d]/g, ''), 10); return Number.isFinite(n) ? n : null; };
const LISTS = ['Motivazione[]', 'Comune[]', 'Zona[]', 'Tipologia[]'], SINGLE = ['Codice', 'Prezzo_da', 'Prezzo_a', 'Locali_da', 'Camere_da', 'Bagni_da', 'Totale_mq_da', 'Totale_mq_a'], FLAGS = { Giardino: 'g', PostoAutoBox: 'p', Balconi: 'b', Ascensore: 'a', Arredato: 'r', Nuovo: 'n', Lusso: 'l' };
function clean(src) {                                                        // FormData or URLSearchParams -> only the fields that are filled in
  const q = new URLSearchParams();
  for (const k of ['Codice', 'Motivazione[]', 'Comune[]', 'Zona[]', 'Tipologia[]', ...SINGLE.slice(1), ...Object.keys(FLAGS)]) for (let v of src.getAll(k)) {
    v = String(v).trim(); if (/^(Prezzo|Totale)/.test(k)) v = digits(v) ?? ''; if (v !== '' && !(q.getAll(k).includes(String(v)))) q.append(k, v);
  }
  return q;
}
const least = (have, v) => v === null || v === '' ? true : v[0] === '>' ? have > digits(v) : have >= digits(v);
function match(q) {
  const A = (k) => q.getAll(k).filter(Boolean), code = (q.get('Codice') || '').replace(/\s+/g, '').toLowerCase(), mot = A('Motivazione[]'), com = A('Comune[]'), zon = A('Zona[]'), tip = A('Tipologia[]'), n = (k) => digits(q.get(k)), fl = Object.keys(FLAGS).filter((k) => q.get(k)).map((k) => FLAGS[k]);
  const p0 = n('Prezzo_da'), p1 = n('Prezzo_a'), m0 = n('Totale_mq_da'), m1 = n('Totale_mq_a');
  return (o) => (!code || o.c.toLowerCase().includes(code)) && (!mot.length || mot.includes('1')) && (!com.length || com.includes(String(o.m))) && (!zon.length || zon.includes(String(o.z))) && (!tip.length || tip.includes(String(o.t)))
    && (p0 === null || o.p >= p0) && (p1 === null || o.p <= p1) && (m0 === null || o.q >= m0) && (m1 === null || o.q <= m1) && least(o.l, q.get('Locali_da')) && least(o.k, q.get('Camere_da')) && least(o.b, q.get('Bagni_da')) && fl.every((f) => o.f.includes(f));
}
function closeMs(but) { $$('.ms-b[aria-expanded=true]').forEach((b) => { if (b !== but) { b.setAttribute('aria-expanded', 'false'); D.getElementById(b.getAttribute('aria-controls')).hidden = true; } }); }
function zones() {                                                           // "Zona" follows "Comune", as on the old site
  if (!form) return; const on = $$('input[name="Comune[]"]:checked', form).map((i) => i.value); let any = false;
  $$('[data-zc]', form).forEach((g) => { const s = on.includes(g.dataset.zc); g.hidden = !s; any ||= s; if (!s) $$('input', g).forEach((i) => { i.checked = false; }); });
  $('[data-zh]', form).hidden = on.length > 0; $('[data-zn]', form).hidden = !on.length || any;
}
function labels() {
  if (!form) return;
  $$('.ms', form).forEach((m) => { const c = $$('input:checked', m), v = $('.ms-v', m); v.removeAttribute('data-t'); v.textContent = !c.length ? t(v.dataset.all) : c.length === 1 ? $('.ck-t', c[0].closest('.ck')).textContent : c.length + ' ' + t('scelti'); });
  const n = $$('.sf-alt input, .sf-alt select', form).filter((i) => i.type === 'checkbox' ? i.checked : i.value).length, b = $('[data-morec]', form); b.hidden = !n; b.textContent = n;
}
function count() { if (!form || !window.CV) return; const n = CV.L.filter(match(clean(new FormData(form)))).length; $('[data-cnt]', form).textContent = n; form.dataset.count = n; }
function fill(q) {                                                           // address -> form
  if (!form) return;
  $$('input[type=checkbox]', form).forEach((i) => { i.checked = !i.disabled && q.getAll(i.name).includes(i.value); }); zones(); $$('input[name="Zona[]"]', form).forEach((i) => { i.checked = !i.closest('[hidden][data-zc]') && q.getAll(i.name).includes(i.value); });
  $$('input[type=text]', form).forEach((i) => { const v = q.get(i.name) || ''; i.value = v && i.name !== 'Codice' && digits(v) !== null ? nf(digits(v)) : v; });
  $$('select', form).forEach((s) => { const v = q.get(s.name); s.value = v ?? ''; if (s.selectedIndex < 0) s.selectedIndex = 0; if (s.name === 'Motivazione[]' && v === null && ![...q.keys()].length) s.value = '1'; });
  if ($$('.sf-alt input, .sf-alt select', form).some((i) => i.type === 'checkbox' ? i.checked : i.value)) altTo(true); labels(); count();
}
function altTo(on) { const b = $('.sf-more', form); b.setAttribute('aria-expanded', String(on)); $('.sf-alt', form).hidden = !on; }
if (form) {
  form.addEventListener('click', (ev) => {
    const b = ev.target.closest('.ms-b'); if (b) { const on = b.getAttribute('aria-expanded') !== 'true'; if (!narrow.matches) closeMs(b); b.setAttribute('aria-expanded', String(on)); D.getElementById(b.getAttribute('aria-controls')).hidden = !on; need().then(count); }
    if (ev.target.closest('.sf-more')) altTo($('.sf-alt', form).hidden);
    if (ev.target.closest('[data-reset]')) { fill(new URLSearchParams()); D.dispatchEvent(new CustomEvent('cv:reset')); }
  });
  D.addEventListener('pointerdown', (ev) => { if (!narrow.matches && !ev.target.closest('.ms')) closeMs(); });
  form.addEventListener('focusin', (ev) => { need().then(count); if (!narrow.matches && !ev.target.closest('.ms')) closeMs(); });
  form.addEventListener('input', () => { zones(); labels(); need().then(count); });
  form.addEventListener('focusout', (ev) => { const i = ev.target; if (i.matches?.('input[inputmode=numeric]') && digits(i.value) !== null) i.value = nf(digits(i.value)); });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault(); closeMs(); const q = clean(new FormData(form));
    const go = new CustomEvent('cv:search', { detail: q, cancelable: true }); if (!D.dispatchEvent(go)) { searchTo(false); return; }
    const s = q.toString(); location.href = ROOT + 'r-immobili/' + (s ? '?' + s : '');
  });
  labels(); if (window.CV) count();
}

/* ---------- favourites (this browser only) */
const favGet = () => { try { const a = JSON.parse(store.get('cv_fav') || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
function favs() { const a = favGet(); H.classList.toggle('has-fav', a.length > 0); $$('[data-favn]').forEach((b) => { b.textContent = a.length; }); $$('[data-fav]').forEach((b) => { const on = a.includes(b.dataset.fav); b.setAttribute('aria-pressed', String(on)); if (b.classList.contains('fav')) b.setAttribute('aria-label', on ? t('Togli dai preferiti') : t('Aggiungi ai preferiti')); }); }
D.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-fav]'); if (!b) return; ev.preventDefault(); let a = favGet(); const id = b.dataset.fav, on = !a.includes(id); a = on ? [...a, id] : a.filter((x) => x !== id); store.set('cv_fav', JSON.stringify(a)); favs();
  toast(on ? t('Aggiunto ai preferiti') + ` <a href="${ROOT}preferiti/">${t('Visualizza i preferiti')}</a>` : t('Tolto dai preferiti')); D.dispatchEvent(new CustomEvent('cv:fav', { detail: { id, on } }));
});
addEventListener('storage', (e) => { if (e.key === 'cv_fav') { favs(); D.dispatchEvent(new CustomEvent('cv:fav', { detail: {} })); } });

/* ---------- contact form: no server, it prepares a WhatsApp message or an email */
const WA = '393288518898', MAIL = 'info@casavivaimmobiliare.it';
$$('form[data-contact]').forEach((f) => {
  const val = (n) => norm(String(f.elements[n]?.value || '')), rules = {
    nome: () => val('nome').length > 1 || t('Scrivi il tuo nome.'), telefono: () => val('telefono').replace(/\D/g, '').length >= 6 || t('Scrivi un numero di telefono valido.'), email: () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email')) || t('Scrivi un indirizzo email valido.'),
    note: () => val('note').length > 2 || t('Scrivi di quali informazioni hai bisogno.'), privacy: () => f.elements.privacy.checked || t('Per inviare serve il consenso alla privacy.') };
  const check = (n) => { const r = rules[n](), i = f.elements[n], e = D.getElementById('e-' + n), ok = r === true; e.hidden = ok; e.textContent = ok ? '' : r; i.classList.toggle('bad', !ok); i.setAttribute('aria-invalid', String(!ok)); return ok; };
  let tried = false; f.addEventListener('input', (ev) => { if (tried && rules[ev.target.name]) check(ev.target.name); });
  D.addEventListener('cv:lang', () => { if (tried) Object.keys(rules).forEach((n) => { if (f.elements[n].classList.contains('bad')) check(n); }); });
  f.addEventListener('submit', (ev) => {
    ev.preventDefault(); tried = true; const bad = Object.keys(rules).filter((n) => !check(n)); if (bad.length) { f.elements[bad[0]].focus(); return; }
    const d = f.dataset, who = [val('nome'), val('cognome')].filter(Boolean).join(' '), about = d.cod ? `Immobile: ${d.obj} - Cod. ${d.cod}\n${d.link}\n\n` : '';
    const text = `Buongiorno, sono ${who}.\n\n${about}${String(f.elements.note.value).trim()}\n\nTelefono: ${val('telefono')}\nEmail: ${val('email')}`, via = ev.submitter?.value === 'mail' ? 'mail' : 'wa';
    const url = via === 'mail' ? `mailto:${MAIL}?subject=${encodeURIComponent(d.cod ? `Richiesta informazioni - Cod. ${d.cod}` : 'Richiesta informazioni dal sito')}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}` : `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
    if (D.dispatchEvent(new CustomEvent('cv:send', { detail: { via, url }, cancelable: true }))) { if (via === 'mail') location.href = url; else window.open(url, '_blank', 'noopener'); }
  });
});
if (location.hash === '#modulo') addEventListener('load', () => $('#modulo')?.scrollIntoView());

/* ---------- home slider */
const hero = $('[data-hero]');
if (hero) {
  const S = $$('[data-hs]', hero), C = $$('[data-hc]', hero), B = $$('[data-hd]', hero), P = $('[data-hpause]', hero); let k = 0, T, stop = still;
  const wake = (s) => { $$('[data-srcset]', s).forEach((e) => { e.srcset = e.dataset.srcset; e.removeAttribute('data-srcset'); }); $$('img[data-src]', s).forEach((e) => { e.src = e.dataset.src; e.removeAttribute('data-src'); }); return $('img', s).decode().catch(() => {}); };
  const go = async (n) => { n = (n + S.length) % S.length; if (n === k) return; await wake(S[n]); k = n; [S, C].forEach((a) => a.forEach((e, i) => e.classList.toggle('on', i === k))); B.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); wake(S[(k + 1) % S.length]); };
  const run = () => { clearInterval(T); if (!stop) T = setInterval(() => { if (!D.hidden && hero.getBoundingClientRect().bottom > 80) go(k + 1); }, 6500); }; const mark = () => { P.setAttribute('aria-pressed', String(stop)); P.innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-${stop ? 'play' : 'pause'}"/></svg>`; };
  B.forEach((b, i) => b.addEventListener('click', () => { go(i); run(); })); P.addEventListener('click', () => { stop = !stop; mark(); run(); }); mark();
  let x0 = null; hero.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true }); hero.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (x0 !== null && Math.abs(d) > 50) { go(k + (d < 0 ? 1 : -1)); run(); } x0 = null; }, { passive: true });
  addEventListener('load', () => setTimeout(() => { run(); wake(S[1 % S.length]); }, 900));
}

/* ---------- showcase: five homes take turns on the big stage, the other four stay below */
const stg = $('[data-stg]');
if (stg) {
  const S = $$('[data-sg]', stg), C = $$('[data-v5] .card'), B = $$('[data-sd]', stg), P = $('[data-sp]', stg); let k = 0, T, stop = still;
  const wake = (s) => { const i = $('img', s); if (i.dataset.src) { i.src = i.dataset.src; i.removeAttribute('data-src'); } return i.decode().catch(() => {}); };
  const go = async (n) => { n = (n + S.length) % S.length; if (n === k) return; k = n; await wake(S[n]); if (k !== n) return; S.forEach((e, i) => e.classList.toggle('on', i === k)); C.forEach((e, i) => e.classList.toggle('off', i === k)); B.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); wake(S[(k + 1) % S.length]); };
  const seen = () => { const r = stg.getBoundingClientRect(); return r.bottom > 120 && r.top < innerHeight - 120; };
  const run = () => { clearInterval(T); stg.classList.toggle('run', !stop); if (!stop) T = setInterval(() => { if (!D.hidden && seen() && !stg.matches(':hover') && !stg.contains(D.activeElement)) go(k + 1); }, 5500); }; const mark = () => { P.setAttribute('aria-pressed', String(stop)); P.innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-${stop ? 'play' : 'pause'}"/></svg>`; };
  C[0]?.classList.add('off'); B.forEach((b, i) => b.addEventListener('click', () => { go(i); run(); })); $('[data-sb]', stg).addEventListener('click', () => { go(k - 1); run(); }); $('[data-sn]', stg).addEventListener('click', () => { go(k + 1); run(); }); P.addEventListener('click', () => { stop = !stop; mark(); run(); }); mark();
  let x0 = null; stg.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true }); stg.addEventListener('touchend', (e) => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) { go(k + (d < 0 ? 1 : -1)); run(); } x0 = null; }, { passive: true });
  addEventListener('load', () => setTimeout(() => { run(); wake(S[1 % S.length]); }, 1500));
}

/* ---------- Leaflet only when a map is needed */
let leafP; const leaf = () => leafP ??= (async () => { const a = ROOT + 'assets/leaflet/'; await css(a + 'leaflet.css'); await script(a + 'leaflet.js'); return window.L; })();
const tiles = (map) => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'tl', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);

window.cv = { $, $$, t, nf, money, paint, toast, script, css, leaf, tiles, clean, match, fill, favGet, favs, need, trap, store, still, ROOT, digits, FLAGS, lang: () => lang, searchTo };
favs(); if (lang !== 'it') setLang(lang); else H.classList.remove('tr');
})();
