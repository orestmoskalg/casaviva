/* One listing: gallery with full screen, share, print, map, video. */
(() => {
'use strict';
const { $, $$, t, toast, leaf, tiles, still, trap } = window.cv, D = document, H = D.documentElement;

/* ---------- gallery: native scrolling with snap, so the finger works as in an app */
const gal = $('[data-gal]'), lb = $('[data-lbx]');
function strip(track, go, cur, thumbs) {
  let k = 0, lock = 0; const N = () => track.children.length;
  const mark = (n) => { k = n; cur.textContent = k + 1; go.forEach((b) => { b.disabled = +(b.dataset.go || b.dataset.lgo) < 0 ? k === 0 : k === N() - 1; }); $$('button', thumbs || D.createElement('i')).forEach((b, i) => { if (i === k) { b.setAttribute('aria-current', 'true'); const c = b.parentElement; if (c.clientWidth) c.scrollTo({ left: b.offsetLeft - c.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); } else b.removeAttribute('aria-current'); }); };
  const to = (n, quick) => { n = Math.max(0, Math.min(N() - 1, n)); lock = Date.now() + (quick ? 120 : 650); track.scrollTo({ left: n * track.clientWidth, behavior: quick || still || Math.abs(n - k) > 3 ? 'instant' : 'smooth' }); mark(n); };
  track.addEventListener('scroll', () => { if (Date.now() < lock) return; const n = Math.round(track.scrollLeft / track.clientWidth); if (n !== k) mark(n); }, { passive: true });
  go.forEach((b) => b.addEventListener('click', () => to(k + +(b.dataset.go || b.dataset.lgo)))); thumbs?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) to([...thumbs.children].indexOf(b)); });
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { to(k + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { to(k - 1); e.preventDefault(); } });
  mark(0); return { to, at: () => k };
}
if (gal) {
  const track = $('[data-track]', gal), G = strip(track, $$('[data-go]', gal), $('[data-cur]', gal), $('[data-thumbs]', gal)), lt = $('[data-ltrack]', lb), th = $('[data-lthumbs]', lb); let L2, back;
  const close = () => { if (lb.hidden) return; const n = L2.at(); lb.hidden = true; H.classList.remove('lb-on'); G.to(n, true); back?.focus({ preventScroll: true }); if (history.state?.lb) history.back(); };
  const open = (n) => {
    if (!L2) { lt.innerHTML = $$('img', track).map((i) => `<li class="gi"><img src="${i.getAttribute('src')}" width="${i.width || 4}" height="${i.height || 3}" alt="${i.alt}" loading="lazy" decoding="async"></li>`).join(''); th.innerHTML = $$('[data-thumbs] img', gal).map((i, k) => `<button type="button" aria-label="Foto ${k + 1}"><img src="${i.getAttribute('src')}" alt=""></button>`).join(''); L2 = strip(lt, $$('[data-lgo]', lb), $('[data-lcur]', lb), th); }
    back = D.activeElement; lb.hidden = false; H.classList.add('lb-on'); L2.to(n, true); lt.focus({ preventScroll: true }); history.pushState({ ...history.state, lb: 1 }, '');
  };
  gal.addEventListener('click', (e) => { const b = e.target.closest('[data-full]'); if (b) open(b.dataset.full === 'cur' ? G.at() : +b.dataset.full); });
  $('[data-lclose]', lb).addEventListener('click', close); lt.addEventListener('click', (e) => { if (e.target.tagName !== 'IMG') close(); });
  lb.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' && e.target !== lt) L2.to(L2.at() + 1); else if (e.key === 'ArrowLeft' && e.target !== lt) L2.to(L2.at() - 1); else trap(lb)(e); });
  addEventListener('popstate', () => { if (!lb.hidden) { const n = L2.at(); lb.hidden = true; H.classList.remove('lb-on'); G.to(n, true); } });
  addEventListener('resize', () => { G.to(G.at(), true); if (L2 && !lb.hidden) L2.to(L2.at(), true); });
}

/* ---------- back to the list with the same filter */
const back = $('[data-back]'); try { const u = sessionStorage.cv_back; if (u && new URL(u).origin === location.origin) { back.href = u; back.classList.add('on'); } } catch {}

/* ---------- share */
const sb = $('[data-share]'), pop = $('#shr');
if (sb) {
  const to = (on) => { pop.hidden = !on; sb.setAttribute('aria-expanded', String(on)); }, nat = $('[data-native]');
  const here = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : location.href;
  $$('[data-sh]', pop).forEach((a) => { const u = new URL(a.href), k = { wa: 'text', fb: 'u', x: 'url', in: 'url' }[a.dataset.sh]; u.searchParams.set(k, a.dataset.sh === 'wa' ? `${$('h1').textContent.replace(/\s+/g, ' ').trim()} - ${$('.sum-p').textContent.replace(/\s+/g, ' ').trim()} ${here}` : here); a.href = u; });
  sb.addEventListener('click', () => to(pop.hidden)); D.addEventListener('pointerdown', (e) => { if (!e.target.closest('.shr')) to(false); }); sb.parentElement.addEventListener('keydown', (e) => { if (e.key === 'Escape') { to(false); sb.focus(); } });
  $('[data-copy]').addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(here); } catch { const i = D.createElement('textarea'); i.value = here; i.style.cssText = 'position:fixed;opacity:0'; D.body.append(i); i.select(); ok = D.execCommand('copy'); i.remove(); } to(false); toast(ok ? t('Link copiato') : here); });
  if (navigator.share) { nat.hidden = false; nat.addEventListener('click', () => { to(false); navigator.share({ title: D.title, url: here }).catch(() => {}); }); }
}

/* ---------- print: the photos of the sheet are loaded first */
const sheet = () => Promise.all($$('.prn img').map((i) => { if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src; } i.loading = 'eager'; return i.decode().catch(() => {}); }));
$('[data-print]')?.addEventListener('click', async () => { await Promise.race([sheet(), new Promise((r) => setTimeout(r, 4000))]); window.print(); }); addEventListener('beforeprint', sheet);

/* ---------- long text, long table */
$$('[data-more]').forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-expanded') !== 'true', d = b.dataset.more === 'desc', e = $(d ? '[data-desc]' : '[data-car]'); b.setAttribute('aria-expanded', String(on)); e.classList.toggle(d ? 'cut' : 'all', d ? !on : on);
  b._it = d ? (on ? 'Chiudi la descrizione' : 'Leggi tutta la descrizione') : (on ? 'mostra di meno' : 'mostra di più'); b.textContent = t(b._it); if (!on) e.scrollIntoView({ block: 'nearest' });
}));
void [t('Chiudi la descrizione'), t('mostra di meno')];

/* ---------- map: only when it comes into view */
const m = $('[data-map]');
if (m) { const draw = async () => { await leaf(); const c = m.dataset.map.split(',').map(Number), map = L.map(m, { center: c, zoom: 15, dragging: !L.Browser.mobile, scrollWheelZoom: false, zoomControl: false }); L.control.zoom({ position: 'bottomright' }).addTo(map); tiles(map); L.circle(c, { color: '#427f41', weight: 1.5, fillColor: '#427f41', fillOpacity: .2, radius: 500 }).addTo(map); m.dataset.ok = 1; }; const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); draw(); } }, { rootMargin: '120px' }); io.observe(m); }

/* ---------- video: YouTube is asked only after the click */
$$('[data-yt]').forEach((b) => b.addEventListener('click', () => { const d = D.createElement('div'); d.className = 'vid'; d.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`; b.replaceWith(d); }));
})();
