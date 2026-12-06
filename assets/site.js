/* Pure Haven Counselling — motion layer (preview) */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* 1. Names, trademarks and hyphenated words never split across lines */
  const KEEP = ['Priya Kaul', 'Havening Techniques®', 'Havening Technique', 'Internal Family Systems', 'Mirroring Hands',
    'Macedon Ranges', 'Dja Dja Wurrung', 'Wurundjeri Woi Wurrung', 'Kulin Nation', 'Medicare rebates', '0432 531 651'];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keepSrc = '(' + KEEP.map(esc).join('|') + '|[A-Za-z’\']+(?:-[A-Za-z]+)+[.,:;)]?)';
  const keepRe = new RegExp(keepSrc, 'g'); const keepTest = new RegExp(keepSrc);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement.closest('script,style,svg,.nw,input,textarea,[data-nokeep]') || !keepTest.test(n.data)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  const texts = []; while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach(n => {
    keepRe.lastIndex = 0;
    const frag = document.createDocumentFragment(); let last = 0; const s = n.data;
    s.replace(keepRe, (m, _g, i) => {
      if (i > last) frag.append(s.slice(last, i));
      const sp = document.createElement('span'); sp.className = 'nw'; sp.textContent = m; frag.append(sp);
      last = i + m.length;
    });
    if (last < s.length) frag.append(s.slice(last));
    n.replaceWith(frag);
  });

  /* 2. Split headings into masked words */
  document.querySelectorAll('[data-split]').forEach(el => {
    let i = 0;
    const wrap = node => {
      [...node.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const parts = c.data.split(/(\s+)/); const f = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { f.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = p; inner.style.setProperty('--i', i++);
            w.append(inner); f.append(w);
          });
          c.replaceWith(f);
        } else if (c.classList && c.classList.contains('nw')) {
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = c.textContent; inner.style.setProperty('--i', i++);
          w.append(inner); c.replaceWith(w);
        } else if (c.nodeType === 1) wrap(c);
      });
    };
    wrap(el);
  });

  /* 3. Scroll-filled text: words brighten as you read */
  document.querySelectorAll('[data-fill]').forEach(el => {
    el.classList.add('fill');
    const walk = node => [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.data.split(/(\s+)/).forEach(p => {
          if (!p) return; if (/^\s+$/.test(p)) { f.append(p); return; }
          const s = document.createElement('span'); s.className = 'fw'; s.textContent = p; f.append(s);
        });
        c.replaceWith(f);
      } else if (c.classList && c.classList.contains('nw')) { c.classList.add('fw'); }
      else if (c.nodeType === 1) walk(c);
    });
    walk(el);
    el._words = [...el.querySelectorAll('.fw')];
  });

  /* 4. Reveal on view */
  document.querySelectorAll('[data-d]').forEach(el => el.style.setProperty('--d', el.dataset.d));
  // clip-path hides an element from IntersectionObserver, so clipped frames are watched through their parent
  const proxy = new Map();
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    (proxy.get(e.target) || [e.target]).forEach(t => t.classList.add('is-in'));
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  document.querySelectorAll('[data-reveal],[data-split],.creds li,[data-in]').forEach(el => io.observe(el));
  document.querySelectorAll('[data-curtain],[data-bloom],[data-rise]').forEach(el => {
    const host = el.parentElement; if (!proxy.has(host)) { proxy.set(host, host.matches('[data-reveal],[data-split]') ? [host] : []); io.observe(host); }
    proxy.get(host).push(el);
  });
  document.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((c, k) => c.style.setProperty('--d', k * 70)));

  /* 5. Header: hide on scroll down, show on scroll up */
  const header = document.querySelector('.site-header');
  let lastY = scrollY;
  /* 6. Mobile menu */
  const mb = document.querySelector('.menu-btn');
  if (mb) mb.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    mb.setAttribute('aria-expanded', open);
    mb.querySelector('b').textContent = open ? 'Close' : 'Menu';
  });
  document.querySelectorAll('.drawer a').forEach((a, k) => a.style.setProperty('--i', k));

  /* 7. Hero video: start when it can play; phone gets its own portrait crop */
  const vid = document.querySelector('.hero__media video');
  if (vid) {
    const small = matchMedia('(max-width: 700px)').matches;
    const c = navigator.connection;
    const lean = c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''));
    if (!RM && !lean && (vid.dataset.src || vid.dataset.srcMobile)) {
      // the still image shows at once; the video only starts loading after the rest of the page is in
      const start = () => {
        vid.src = (small && vid.dataset.srcMobile) || vid.dataset.src;
        vid.muted = true; vid.playsInline = true;
        const go = () => vid.play().then(() => vid.classList.add('is-playing')).catch(() => {});
        vid.addEventListener('canplay', go, { once: true });
        vid.load();
      };
      const later = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 400));
      if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
    }
  }

  /* 8. Testimonials */
  document.querySelectorAll('[data-quotes]').forEach(root => {
    const stage = root.querySelector('.qstage');
    const qs = [...root.querySelectorAll('.quote')]; let k = 0, t;
    const dur = 9000;
    const show = n => {
      qs[k].classList.remove('is-active'); k = (n + qs.length) % qs.length; qs[k].classList.add('is-active');
      clearTimeout(t); if (!RM) t = setTimeout(() => show(k + 1), dur);
    };
    stage.style.setProperty('--qdur', dur / 1000 + 's');
    root.querySelector('[data-prev]').addEventListener('click', () => show(k - 1));
    root.querySelector('[data-next]').addEventListener('click', () => show(k + 1));
    let left = dur;
    stage.addEventListener('mouseenter', () => { stage.classList.add('is-paused'); clearTimeout(t); });
    stage.addEventListener('mouseleave', () => { stage.classList.remove('is-paused'); if (!RM) t = setTimeout(() => show(k + 1), 3500); });
    qs[0].classList.add('is-active'); if (!RM) t = setTimeout(() => show(1), dur);
  });

  /* 9. Steps: the step in the middle of the screen lights up */
  const sio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-active', e.isIntersecting)),
    { rootMargin: '-42% 0px -42% 0px' });
  document.querySelectorAll('.step').forEach(s => sio.observe(s));

  /* 10. Contact form (preview only) */
  const form = document.querySelector('[data-preview-form]');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    form.querySelector('.form-note').textContent = 'Preview only: on the live site this sends your message to Priya.';
  });

  /* 11. The thread: a hand-drawn line winds down the margin of the light sections only.
     It stops just above every dark green band, and the last run ends in the heart. */
  const thread = document.querySelector('.thread');
  let runs = [], threadHeart, heartY = 0;
  const HEART = 'M14 26 C 6 20 0 15 0 8.5 C 0 3.6 3.6 0 8 0 C 10.6 0 12.8 1.4 14 3.4 C 15.2 1.4 17.4 0 20 0 C 24.4 0 28 3.6 28 8.5 C 28 15 22 20 14 26 Z';
  const buildThread = () => {
    runs = []; threadHeart = null;
    if (!thread || getComputedStyle(thread).display === 'none') return;
    // collapse first so the line never counts itself, then size it to end at the footer
    thread.style.height = '0px';
    const base = thread.getBoundingClientRect().top + scrollY; // the admin bar pushes the page down
    const foot = document.querySelector('.site-footer');
    const end = foot ? foot.getBoundingClientRect().bottom + scrollY : document.body.getBoundingClientRect().bottom + scrollY;
    const H = Math.max(1, Math.ceil(end - base)), W = innerWidth;
    const wrap = Math.min(W - 2 * 56, 1160);
    const margin = (W - wrap) / 2;
    const x0 = margin * .5, amp = Math.min(margin * .3, 46), seg = 360, GAP = 56;
    const startEl = document.querySelector('[data-thread-start]');
    const heroEl = document.querySelector('.hero');
    const startY = startEl ? startEl.getBoundingClientRect().top + scrollY : heroEl ? heroEl.getBoundingClientRect().bottom + scrollY : 0;
    // light stretches of the page, between the dark bands
    const blocks = [...document.querySelectorAll('main section, .site-footer')].map(el => {
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, bottom: r.bottom + scrollY, dark: el.matches('.dark, .site-footer') };
    });
    const light = [];
    blocks.forEach(bk => {
      if (bk.dark || bk.bottom <= startY) return;
      const top = Math.max(bk.top, startY);
      const last = light[light.length - 1];
      if (last && Math.abs(last.bottom - top) < 2) last.bottom = bk.bottom; else light.push({ top, bottom: bk.bottom });
    });
    let svg = '';
    light.forEach((L, k) => {
      const isLast = k === light.length - 1;
      const y0 = L.top + (k === 0 ? 40 : GAP), y1 = L.bottom - (isLast ? 44 : GAP);
      if (y1 - y0 < 120) return;
      // waves spaced to fill the run exactly, so the line ends on a curve (never a straight tail)
      const count = Math.max(1, Math.round((y1 - y0) / seg)), step = (y1 - y0) / count;
      let d = `M ${x0} ${y0}`, y = y0, s = 1, n = 0;
      for (let c = 0; c < count; c++) {
        const ny = y0 + step * (c + 1), seg = step;
        if (n % 3 === 1) {
          const cy = (y + ny) / 2, r = amp * .62;
          d += ` C ${x0 + s * amp} ${y + seg * .25}, ${x0 + s * amp * 1.2} ${cy - r}, ${x0 + s * r * .2} ${cy - r}`;
          d += ` C ${x0 - s * r * 1.1} ${cy - r}, ${x0 - s * r * 1.1} ${cy + r * .9}, ${x0 + s * r * .3} ${cy + r * .6}`;
          d += ` C ${x0 + s * amp * 1.1} ${cy + r * .3}, ${x0 - s * amp * .4} ${ny - seg * .2}, ${x0} ${ny}`;
        } else {
          d += ` C ${x0 + s * amp} ${y + seg * .33}, ${x0 - s * amp} ${y + seg * .66}, ${x0} ${ny}`;
        }
        y = ny; s *= -1; n++;
      }
      svg += `<path class="line" d="${d}"/>`;
      runs.push({ y0, y1 });
      if (isLast) { svg += `<g transform="translate(${x0 - 14} ${y1 - 4})"><path class="end-heart" d="${HEART}"/></g>`; heartY = y1; }
    });
    thread.setAttribute('viewBox', `0 0 ${W} ${H}`);
    thread.style.height = H + 'px';
    thread.innerHTML = `<g transform="translate(0 ${-base})">${svg}</g>`;
    [...thread.querySelectorAll('.line')].forEach((el, k) => {
      const len = el.getTotalLength(); runs[k].el = el; runs[k].len = len;
      el.style.strokeDasharray = len; el.style.strokeDashoffset = len;
    });
    threadHeart = thread.querySelector('.end-heart');
  };

  /* 12. Scroll-driven values */
  const pins = [...document.querySelectorAll('[data-pin]')];
  const views = [...document.querySelectorAll('[data-view]')];
  const fills = [...document.querySelectorAll('.fill')];
  const rings = document.querySelector('.rings');
  const journey = document.querySelector('.journey');

  let ticking = false;
  const frame = () => {
    ticking = false;
    const vh = innerHeight, y = scrollY;
    if (header) {
      const down = y > lastY && y > 240 && !document.body.classList.contains('menu-open');
      header.classList.toggle('is-hidden', down);
      lastY = y;
    }
    pins.forEach(el => {
      const r = el.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(r.height - vh, 1));
      el.style.setProperty('--p', RM ? 0 : p.toFixed(4));
    });
    views.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      el.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
    });
    fills.forEach(el => {
      const r = el.getBoundingClientRect();
      const p = clamp((vh * .88 - r.top) / (r.height + vh * .35));
      const n = el._words.length;
      el._words.forEach((w, k) => w.style.setProperty('--o', (.28 + .72 * clamp(p * n * 1.15 - k)).toFixed(3)));
    });
    if (rings) {
      const r = rings.getBoundingClientRect();
      const m = RM ? 1 : clamp((vh * .95 - r.top) / (vh * .55));
      const h = RM ? 1 : clamp((m - .7) / .3);
      rings.style.setProperty('--m', m.toFixed(3));
      rings.style.setProperty('--h', h.toFixed(3));
    }
    if (journey) {
      const r = journey.getBoundingClientRect();
      const p = RM ? 1 : clamp((vh * .8 - r.top) / (r.height + vh * .2));
      journey.style.setProperty('--p2', p.toFixed(3));
      const nodes = journey.querySelectorAll('.jnode');
      nodes.forEach((nd, k) => nd.classList.toggle('is-on', p >= k / nodes.length + .02 || RM));
    }
    if (runs.length) {
      const reach = y + vh * .72;
      runs.forEach(r => {
        const p = RM ? 1 : clamp((reach - r.y0) / (r.y1 - r.y0));
        r.el.style.strokeDashoffset = (r.len * (1 - p)).toFixed(1);
      });
      if (threadHeart) threadHeart.style.setProperty('--hs', RM ? 1 : clamp((reach - heartY) / 60).toFixed(3));
    }
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };

  /* Smooth wheel scrolling on desktop (native on touch and with reduced motion) */
  let lenis;
  if (!RM && !touch && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    lenis.on('scroll', req);
  }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', () => { buildThread(); req(); });
  addEventListener('ph:fitted', () => { buildThread(); req(); });
  addEventListener('load', () => { buildThread(); req(); });
  if (document.fonts) document.fonts.ready.then(() => { buildThread(); req(); });
  buildThread(); frame();

  /* 10. Buttons lean towards the pointer and spring back */
  if (!RM && !touch) {
    document.querySelectorAll('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${((e.clientX - r.left) / r.width - .5) * 12}px ${((e.clientY - r.top) / r.height - .5) * 10}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  /* 11. Next page is fetched the moment a link is pointed at, so it opens instantly */
  if (!HTMLScriptElement.supports || !HTMLScriptElement.supports('speculationrules')) {
    const done = new Set();
    const warm = a => {
      if (!a || a.origin !== location.origin || a.hash && a.pathname === location.pathname || done.has(a.href) || /wp-admin|wp-login/.test(a.pathname)) return;
      done.add(a.href); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l);
    };
    document.addEventListener('pointerover', e => warm(e.target.closest && e.target.closest('a[href]')), { passive: true });
    document.addEventListener('touchstart', e => warm(e.target.closest && e.target.closest('a[href]')), { passive: true });
  }
})();
