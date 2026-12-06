/* Pure Haven Counselling — headlines stay on one line whenever they can, on every screen size.
   1. A headline in a narrow text column may run out to the full page width.
   2. If it still doesn't fit, it shrinks a little (to 80% at most).
   3. Only truly long headlines wrap, and then into even lines (text-wrap: balance in site.css). */
(() => {
  const SEL = 'main h1, main h2, main h3, main .sub';
  const MIN_SCALE = 0.8;
  let lastW = 0;

  const contentRight = el => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
  };

  const fitOne = el => {
    el.style.fontSize = ''; el.style.maxWidth = ''; el.style.width = '';
    if (!el.offsetParent || !el.textContent.trim()) return;
    const narrow = el.parentElement.closest('.narrow');
    let avail;
    if (narrow) {
      // the normal page width (.wrap without the narrow cap), measured from the section around it
      const sec = narrow.parentElement.getBoundingClientRect();
      const gutter = Math.min(56, Math.max(20, innerWidth * .05));
      const wrapW = Math.min(sec.width - 2 * gutter, 1160);
      const right = Math.max(sec.left + (sec.width + wrapW) / 2, contentRight(narrow));
      avail = Math.floor(right - el.getBoundingClientRect().left);
    } else {
      el.style.maxWidth = 'none';                       // its own column or grid cell is the limit
      avail = Math.floor(el.getBoundingClientRect().width);
      el.style.maxWidth = '';
    }
    if (avail <= 0) return;
    // natural one-line width
    const ws = el.style.whiteSpace;
    el.style.whiteSpace = 'nowrap'; el.style.width = 'max-content'; el.style.maxWidth = 'none';
    const natural = Math.ceil(el.getBoundingClientRect().width);
    el.style.whiteSpace = ws; el.style.width = ''; el.style.maxWidth = '';
    if (natural <= avail) {
      el.style.maxWidth = 'none';
      if (narrow) el.style.width = 'max-content';
    } else if (natural * MIN_SCALE <= avail) {
      const fs = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = (fs * (avail / natural) * 0.985).toFixed(2) + 'px';
      el.style.maxWidth = 'none';
      if (narrow) el.style.width = 'max-content';
    } else {
      if (narrow) { el.style.maxWidth = 'none'; el.style.width = avail + 'px'; }
      fewerLines(el);
    }
  };

  // A headline that has to wrap: if shrinking it a little saves a line, do that.
  const lines = el => {
    const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.15;
    return Math.round(el.getBoundingClientRect().height / lh);
  };
  const fewerLines = el => {
    const fs = parseFloat(getComputedStyle(el).fontSize), n = lines(el);
    if (n < 2) return;
    for (let k = 0.97; k >= MIN_SCALE - 0.001; k -= 0.03) {
      el.style.fontSize = (fs * k).toFixed(2) + 'px';
      if (lines(el) < n) return;
    }
    el.style.fontSize = '';
  };

  const fitAll = () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    document.querySelectorAll(SEL).forEach(fitOne);
    window.dispatchEvent(new Event('ph:fitted'));
  };

  const ready = () => { lastW = 0; fitAll(); };
  // run again once site.js has split headings into word spans, and after images/fonts settle
  const later = () => requestAnimationFrame(() => requestAnimationFrame(ready));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { ready(); later(); }); else { ready(); later(); }
  addEventListener('load', ready);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready);
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fitAll, 120); });
  window.phFit = ready;
  // Elementor editor: fit again whenever a section is changed in the panel
  if (window.jQuery) jQuery(window).on('elementor/frontend/init', () => {
    const ef = window.elementorFrontend; let t3;
    if (ef && ef.hooks) ef.hooks.addAction('frontend/element_ready/global', () => { clearTimeout(t3); t3 = setTimeout(ready, 80); });
  });
})();
