/* Panateca · interacción general (sin dependencias, sin cookies) */
(() => {
  'use strict';
  const d = document;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
  };
  d.documentElement.classList.add('js');

  /* ---------- Cabecera: fondo al bajar, se esconde al seguir bajando ---------- */
  const top = $('[data-top]');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    if (top) {
      top.classList.toggle('is-solid', y > 30);
      const menuOpen = $('[data-menu]')?.classList.contains('is-open');
      top.classList.toggle('is-hidden', !menuOpen && y > 500 && y > lastY + 4);
      if (y < lastY - 4) top.classList.remove('is-hidden');
    }
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  const menuBtn = $('[data-menu-btn]');
  const menu = $('[data-menu]');
  const setMenu = (open) => {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    $('.sr', menuBtn).textContent = open ? 'Cerrar menú' : 'Abrir menú';
    menu.classList.toggle('is-open', open);
  };
  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu || d.createElement('div')).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Sección activa en el menú ---------- */
  const navLinks = $$('.top__nav a');
  if ('IntersectionObserver' in window && navLinks.length) {
    const map = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { navLinks.forEach((a) => a.classList.remove('is-on')); map.get(en.target.id)?.classList.add('is-on'); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = d.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Aparición suave al hacer scroll ---------- */
  const reveals = $$('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    // pequeño escalonado entre hermanos
    reveals.forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      const i = sibs.indexOf(el);
      if (i > 0) el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
    });
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Vídeos del obrador: solo se reproducen cuando se ven ---------- */
  const autos = $$('video[data-auto]');
  if (reduce) {
    autos.forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) {
        if (v.preload === 'none') v.preload = 'auto';
        v.play().catch(() => {});
      } else v.pause();
    }), { threshold: 0.25 });
    autos.forEach((v) => io.observe(v));
  }

  /* ---------- Visor de imágenes ---------- */
  const lupa = $('[data-lupa]');
  const lupaImg = $('[data-lupa-img]');
  if (lupa && lupaImg && typeof lupa.showModal === 'function') {
    $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
      const img = $('img', b);
      lupaImg.src = b.dataset.zoom;
      lupaImg.alt = img ? img.alt : '';
      lupa.showModal();
    }));
    $('[data-lupa-x]').addEventListener('click', () => lupa.close());
    lupa.addEventListener('click', (e) => { if (e.target === lupa) lupa.close(); });
    lupa.addEventListener('close', () => { lupaImg.removeAttribute('src'); });
  } else {
    // sin <dialog>: abrir la imagen directamente
    $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { location.href = b.dataset.zoom; }));
  }

  /* ---------- Estadística anónima (solo si se acepta) ---------- */
  const CONSENT_KEY = 'panateca-consent';
  const consentBox = $('[data-consent]');
  const optedOutByBrowser = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const consent = () => store.get(CONSENT_KEY);
  const device = () => (innerWidth < 700 ? 'm' : innerWidth < 1100 ? 't' : 'd');
  const refHost = () => { try { const h = new URL(d.referrer).hostname; return h === location.hostname ? '' : h; } catch { return ''; } };
  const send = (payload) => {
    if (consent() !== 'yes' || optedOutByBrowser) return;
    const body = JSON.stringify(payload);
    const url = 'api/hit.php';
    if (navigator.sendBeacon) navigator.sendBeacon(url, body);
    else fetch(url, { method: 'POST', body, keepalive: true, credentials: 'omit' }).catch(() => {});
  };
  const page = () => location.pathname.replace(/^.*\/Panateca/i, '') || '/';
  const pageView = () => send({ t: 'view', p: page(), r: refHost(), d: device() });
  const showConsent = (show) => { if (consentBox) consentBox.hidden = !show; };
  const decide = (val) => { store.set(CONSENT_KEY, val); showConsent(false); if (val === 'yes') pageView(); };
  if (consentBox) {
    $('[data-consent-yes]', consentBox).addEventListener('click', () => decide('yes'));
    $('[data-consent-no]', consentBox).addEventListener('click', () => decide('no'));
    if (!consent() && !optedOutByBrowser) setTimeout(() => showConsent(true), 1800);
  }
  $$('[data-consent-open]').forEach((b) => b.addEventListener('click', () => { showConsent(true); $('[data-consent-yes]', consentBox)?.focus(); }));
  if (consent() === 'yes') pageView();
  // eventos sueltos: vista 3D usada y vídeos reproducidos
  d.addEventListener('panateca:evento', (e) => send({ t: 'event', e: e.detail, d: device() }));
  $$('.vid video').forEach((v, i) => v.addEventListener('play', () => send({ t: 'event', e: i ? 'video-proceso' : 'video-agar', d: device() }), { once: true }));

  /* ---------- Contador público y discreto ---------- */
  const visits = $('[data-visits]');
  if (visits) {
    fetch('api/count.php', optedOutByBrowser ? { credentials: 'omit' } : { method: 'POST', credentials: 'omit' })
      .then((r) => r.json()).then((j) => {
        const n = +j.total;
        if (!Number.isFinite(n) || n < 1) return;
        $('[data-visits-n]', visits).textContent = n.toLocaleString('es-ES');
        $('span', visits).textContent = n === 1 ? 'visita' : 'visitas';
        visits.hidden = false;
      }).catch(() => {});
  }
})();
