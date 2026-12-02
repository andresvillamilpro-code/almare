/* Studio motion runtime — .claude/templates/motion/motion.js
 * Copy into a client site (e.g. site/public/motion.js), load with `defer`, after motion.css.
 * Architecture reverse-engineered from the Zen premium kit (see MOTION-ARCHITECTURE.md):
 *   - every effect is a data-mo-* attribute; this file "wakes it up"; HTML stays readable without it
 *   - JS only writes state (classes, CSS custom properties, transform/opacity); CSS owns the look
 *   - four clocks: onView (once), whileVisible (loops), the shared scroll bus, the pointer lerp
 *   - prefers-reduced-motion → every component shows its final state, still
 * No dependencies. ~ES5 so it runs anywhere without a build step. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  root.classList.add('mo-js');
  var RM = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (RM) root.classList.add('mo-rm');
  var FINE = !!(w.matchMedia && w.matchMedia('(hover:hover) and (pointer:fine)').matches);

  /* ---------- helpers ---------- */
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || d).querySelectorAll(sel)); }
  function num(el, n, def) { var v = parseFloat(el.getAttribute(n)); return isNaN(v) ? def : v; }
  function attr(el, n, def) { var v = el.getAttribute(n); return v === null || v === '' ? def : v; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- clock 1: once, when it comes into view ---------- */
  function onView(el, fn, opts) {
    if (!('IntersectionObserver' in w)) { fn(el); return; }
    /* a block taller than the screen can never be 12 % visible: its threshold is lowered to what can be seen.
     * A jump (an anchor link, a fast fling) can carry a block from below the screen to above it without it ever
     * "intersecting": anything already scrolled past counts as seen. */
    var t = (opts && opts.threshold) || 0.12, h = el.getBoundingClientRect().height;
    if (h > 0) t = Math.min(t, (w.innerHeight * 0.5) / h);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { io.unobserve(e.target); fn(e.target); } });
    }, { rootMargin: (opts && opts.margin) || '0px 0px -8% 0px', threshold: t });
    io.observe(el);
  }
  /* ---------- clock 2: loops that run only while on screen and while the tab is shown ---------- */
  function whileVisible(el, start, stop) {
    var seen = false, on = false;
    function sync() { var want = seen && !d.hidden; if (want !== on) { on = want; (on ? start : stop)(); } }
    if (!('IntersectionObserver' in w)) { seen = true; sync(); return; }
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.05 }).observe(el);
    d.addEventListener('visibilitychange', sync);
  }
  /* ---------- clock 3: ONE scroll listener, rAF-throttled, shared by every scroll-linked piece ---------- */
  var scrollers = [], ticking = false, canScroll = true;
  function measure() { canScroll = root.scrollHeight - w.innerHeight > 40; } // inside an auto-height iframe nothing scrolls
  function tick() { ticking = false; measure(); for (var i = 0; i < scrollers.length; i++) scrollers[i](); }
  function request() { if (!ticking) { ticking = true; w.requestAnimationFrame(tick); } }
  function onScroll(fn) { scrollers.push(fn); fn(); }
  w.addEventListener('scroll', request, { passive: true });
  w.addEventListener('resize', request);
  w.addEventListener('load', request);
  /* ---------- clock 4: pointer follow with easing (lerp), stops itself when it has arrived ---------- */
  function follow(host, apply, k) {
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false; k = k || 0.12;
    function step() {
      x += (tx - x) * k; y += (ty - y) * k; apply(x, y);
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? w.requestAnimationFrame(step) : 0;
    }
    host.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = host.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!on) { on = true; x = tx; y = ty; host.classList.add('mo-lit'); }
      if (!raf) raf = w.requestAnimationFrame(step);
    });
    host.addEventListener('pointerleave', function () { on = false; host.classList.remove('mo-lit'); });
  }

  /* ============ components: C[name] runs once per [data-mo-name] element ============ */
  var C = {};

  /* Reveal on scroll. Values: (empty) | hero | left | right | zoom. The hero plays at load, not on scroll. */
  C.reveal = function (el) {
    if (RM) { el.classList.add('mo-in'); return; }
    if (el.getAttribute('data-mo-reveal') === 'hero') { setTimeout(function () { el.classList.add('mo-in'); }, 60); return; }
    onView(el, function () { el.classList.add('mo-in'); });
  };
  /* Stagger: gives each reveal inside a growing delay (data-mo-stagger="90" ms) */
  C.stagger = function (el) {
    var ms = num(el, 'data-mo-stagger', 90), i = 0;
    $all('[data-mo-reveal]', el).forEach(function (c) { if (!c.style.getPropertyValue('--mo-d')) c.style.setProperty('--mo-d', (i++ * ms) + 'ms'); });
  };

  /* Parallax: an oversized image drifts against its box. data-mo-parallax="0.22" (speed) */
  C.parallax = function (el) {
    if (RM) return;
    var sp = num(el, 'data-mo-parallax', 0.22) || 0.22, box = el.closest('[data-mo-box]') || el.parentElement;
    onScroll(function () {
      if (!canScroll) { el.style.transform = ''; return; }
      var r = box.getBoundingClientRect(), vh = w.innerHeight;
      if (r.bottom < -100 || r.top > vh + 100) return;               // off screen: touch nothing
      el.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - vh / 2) * -sp).toFixed(1) + 'px,0)';
    });
  };

  /* Curtain hero: the hero holds still (sticky) and the next sections slide up over it; its content eases back and a
   * shade deepens. Only switched on when safe: motion allowed, page scrolls, hero fits the screen, a section follows.
   * data-mo-curtain on the hero · data-mo-dim (0.6) · data-mo-fade (0.4) · data-mo-drift (28 px) */
  C.curtain = function (el) {
    var shade = d.createElement('i'); shade.className = 'mo-curtain-shade'; shade.setAttribute('aria-hidden', 'true');
    el.insertBefore(shade, el.firstChild);
    if (RM) return;
    var next = el.nextElementSibling; if (!next) return;
    var kids = $all(':scope > .mo-curtain-ease', el);
    var dim = num(el, 'data-mo-dim', 0.6), fade = num(el, 'data-mo-fade', 0.4), drift = num(el, 'data-mo-drift', 28);
    var on = false, last = -1;
    for (var n = next; n; n = n.nextElementSibling) n.classList.add('mo-over');   // what passes over must be opaque
    function paint(p) {
      if (p === last) return; last = p;
      shade.style.opacity = p ? (dim * p).toFixed(3) : '';
      var o = p ? (1 - fade * p * (2 - p)).toFixed(3) : '', t = p ? 'translate3d(0,' + (-drift * p).toFixed(1) + 'px,0)' : '';
      kids.forEach(function (k) { k.style.opacity = o; k.style.transform = t; });
      el.classList.toggle('mo-covered', p >= 1);                            // fully covered: stop painting it
    }
    onScroll(function () {
      var h = el.offsetHeight, vh = w.innerHeight, safe = canScroll && h <= vh + 1;
      var nt = next.getBoundingClientRect().top;
      /* switch only while it cannot be seen moving: at the very top (nothing scrolled past) */
      if (safe !== on && (w.scrollY < 2 || !safe)) { on = safe; el.classList.toggle('mo-curtain-on', on); }
      paint(on ? Math.round(clamp(1 - nt / h, 0, 1) * 1000) / 1000 : 0);
    });
    /* keyboard: a focused link under the curtain is brought back into view */
    el.addEventListener('focusin', function () { if (on && last > 0) w.scrollTo({ top: 0 }); });
  };

  /* Words rise in turn (headings). Screen readers get the sentence once (aria-label), not word fragments. */
  C.split = function (el) {
    if (RM) return;
    var n = 0; el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = d.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (wd) {
            if (!wd) return;
            if (/^\s+$/.test(wd)) { f.appendChild(d.createTextNode(' ')); return; }
            var o = d.createElement('span'); o.className = 'mo-w'; o.setAttribute('aria-hidden', 'true');
            var i = d.createElement('span'); i.style.setProperty('--mo-w', n++); i.textContent = wd; o.appendChild(i); f.appendChild(o);
          });
          node.replaceChild(f, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
      });
    })(el);
    onView(el, function () { el.classList.add('mo-in'); }, { threshold: 0.35 });
  };

  /* Odometer: each digit is a column of 0-9 that rolls to its value. Reads as one value (role=img + aria-label). */
  C.odometer = function (el) {
    if (RM) return;
    var v = el.textContent.trim(); el.setAttribute('role', 'img'); el.setAttribute('aria-label', v); el.textContent = '';
    v.split('').forEach(function (ch, i) {
      if (!/\d/.test(ch)) { var s = d.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); return; }
      var col = d.createElement('i'); col.style.setProperty('--mo-d', i); col.setAttribute('aria-hidden', 'true');
      for (var k = 0; k <= 10 + (+ch); k++) { var b = d.createElement('b'); b.textContent = k % 10; col.appendChild(b); }
      col.setAttribute('data-to', 10 + (+ch)); el.appendChild(col);
    });
    onView(el, function () { $all('i', el).forEach(function (c) { c.style.transform = 'translateY(-' + c.getAttribute('data-to') + 'em)'; }); }, { threshold: 0.6 });
  };

  /* Count up: data-mo-count="250" data-mo-dur="1400" data-mo-prefix / -suffix; locale from the nearest [lang].
   * Write the FINAL value in the HTML: that is what a visitor without JavaScript (and a search engine) reads. */
  function fmtNum(el, v) {
    var loc = ((el.closest('[lang]') || root).getAttribute('lang') || 'fr-CA');
    return attr(el, 'data-mo-prefix', '') + new Intl.NumberFormat(loc).format(Math.round(v)) + attr(el, 'data-mo-suffix', '');
  }
  function countTo(el, to) {
    var from = num(el, 'data-mo-from', 0), dur = num(el, 'data-mo-dur', 1400), t0 = null;
    function out(v) { el.textContent = fmtNum(el, v); }
    if (RM) { out(to); return; }
    (function step(t) {
      if (t0 === null) t0 = t;
      var k = clamp((t - t0) / dur, 0, 1); out(from + (to - from) * (1 - Math.pow(1 - k, 3)));   // ease-out cubic
      if (k < 1) w.requestAnimationFrame(step);
    })(performance.now());
  }
  C.count = function (el) {
    var to = num(el, 'data-mo-count', 0);
    if (RM) { countTo(el, to); return; }
    el.textContent = fmtNum(el, num(el, 'data-mo-from', 0));   // only reset when it will animate
    onView(el, function () { countTo(el, to); });
  };

  /* SVG line that draws itself (underline, signature, route). The path length is measured, not guessed. */
  C.draw = function (el) {
    $all('path, line, polyline, circle', el).forEach(function (p) { if (p.getTotalLength) p.style.setProperty('--mo-len', Math.ceil(p.getTotalLength())); });
    if (RM) { el.classList.add('mo-in'); return; }
    onView(el, function () { el.classList.add('mo-in'); });
  };

  /* Text that decodes like a scanner (data-mo-scramble). Real text is in the HTML; screen readers get it once. */
  C.scramble = function (el) {
    var word = el.textContent; if (RM) return;
    el.setAttribute('aria-label', word);
    onView(el, function () {
      var n = 0, G = 'ABCDEFGHJKLMNPRSTUVXZ0123456789', id = setInterval(function () {
        n++; el.textContent = word.split('').map(function (c, i) { return c === ' ' || i < n * 2 ? c : G[(Math.random() * G.length) | 0]; }).join('');
        if (n * 2 >= word.length) { clearInterval(id); el.textContent = word; }
      }, 34);
    });
  };

  /* Loops written in CSS run only while seen: the element gets .mo-run while visible (data-mo-loop) */
  C.loop = function (el) {
    if (RM) return;
    whileVisible(el, function () { el.classList.add('mo-run'); }, function () { el.classList.remove('mo-run'); });
  };

  /* Auto tour: children take turns being .mo-on every data-mo-cycle ms; it pauses for the mouse, the keyboard and
   * off-screen, and a child that is hovered or focused becomes the current one. */
  C.cycle = function (el) {
    var items = Array.prototype.slice.call(el.children), cur = 0, timer = 0, held = false, seen = false, ms = num(el, 'data-mo-cycle', 3600);
    if (items.length < 2) return;
    function show(i) { cur = (i + items.length) % items.length; items.forEach(function (c, j) { c.classList.toggle('mo-on', j === cur); }); }
    function arm() { clearTimeout(timer); if (RM || held || !seen) return; timer = setTimeout(function () { show(cur + 1); arm(); }, ms); }
    items.forEach(function (c, i) {
      c.addEventListener('pointerenter', function () { held = true; show(i); arm(); });
      c.addEventListener('focusin', function () { held = true; show(i); arm(); });
    });
    el.addEventListener('pointerleave', function () { held = false; arm(); });
    el.addEventListener('focusout', function (e) { if (!el.contains(e.relatedTarget)) { held = false; arm(); } });
    show(0);
    whileVisible(el, function () { seen = true; arm(); }, function () { seen = false; clearTimeout(timer); });
  };

  /* Scroll-scrubbed grow: a framed picture grows to full width as its section comes up (data-mo-grow) */
  C.grow = function (el) {
    if (RM) return;
    var box = el.parentElement;
    onScroll(function () {
      var r = box.getBoundingClientRect(), vh = w.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp((vh - r.top) / (vh * 0.85), 0, 1);
      el.style.setProperty('--mo-s', (0.86 + 0.14 * p).toFixed(4));
      el.classList.toggle('mo-full', p >= 0.999);
    });
  };

  /* Page progress, 0→1, as --mo-p on the element (a bar, a ring around the logo…) (data-mo-progress) */
  C.progress = function (el) {
    onScroll(function () { var max = root.scrollHeight - w.innerHeight; el.style.setProperty('--mo-p', max > 0 ? clamp(w.scrollY / max, 0, 1).toFixed(4) : '0'); });
  };

  /* Tilt toward the pointer, with a glare at the pointer (mouse only) (data-mo-tilt="5") */
  C.tilt = function (el) {
    if (RM || !FINE) return;
    var deg = num(el, 'data-mo-tilt', 5);
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      el.classList.add('mo-tilting');
      el.style.setProperty('--mo-ry', (px * deg).toFixed(2) + 'deg'); el.style.setProperty('--mo-rx', (-py * deg * 0.8).toFixed(2) + 'deg');
      el.style.setProperty('--mo-gx', Math.round(e.clientX - r.left) + 'px'); el.style.setProperty('--mo-gy', Math.round(e.clientY - r.top) + 'px');
    });
    el.addEventListener('pointerleave', function () { el.classList.remove('mo-tilting'); el.style.setProperty('--mo-rx', '0deg'); el.style.setProperty('--mo-ry', '0deg'); });
  };

  /* A soft light that follows the pointer over a section (data-mo-light) — the "work lamp" / cursor glow */
  C.light = function (el) {
    if (RM || !FINE) return;
    var l = d.createElement('i'); l.className = 'mo-light'; l.setAttribute('aria-hidden', 'true'); el.insertBefore(l, el.firstChild);
    follow(el, function (x, y) { l.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; });
  };

  /* Endless row: the content is repeated until each half is wider than the screen, then moved by exactly one half */
  C.marquee = function (el) {
    var track = d.createElement('div'); track.className = 'mo-mq-track';
    var orig = Array.prototype.slice.call(el.children);
    orig.forEach(function (k) { track.appendChild(k); }); el.appendChild(track);
    if (RM) return;
    function build() {
      $all('[data-mo-clone]', track).forEach(function (c) { c.remove(); });
      var setW = track.scrollWidth || 1, reps = Math.max(1, Math.ceil((el.clientWidth + 1) / setW));
      for (var r = 1; r < reps * 2; r++) orig.forEach(function (k) { var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.setAttribute('data-mo-clone', ''); track.appendChild(c); });
      track.style.setProperty('--mo-mq-dur', (track.scrollWidth / 2 / num(el, 'data-mo-speed', 38)).toFixed(1) + 's');
    }
    build(); w.addEventListener('load', build);
    whileVisible(el, function () { el.classList.add('mo-run'); }, function () { el.classList.remove('mo-run'); });
  };

  /* ---------- non-attribute pieces ---------- */
  function header(el) { onScroll(function () { el.classList.toggle('mo-scrolled', w.scrollY > 8); }); }

  /* ---------- init: idempotent, safe to call again on injected DOM; one broken piece never stops the others ---------- */
  function init(ctx) {
    var c = ctx || d;
    Object.keys(C).forEach(function (k) {
      $all('[data-mo-' + k + ']', c).forEach(function (el) {
        if (el.__mo && el.__mo[k]) return;
        (el.__mo = el.__mo || {})[k] = 1;
        try { C[k](el); } catch (e) { if (w.console) console.error('[motion] ' + k, e); }
      });
    });
    $all('.mo-header', c).forEach(function (h) { if (!h.__moH) { h.__moH = 1; header(h); } });
    request();
  }
  w.Motion = { init: init, countTo: countTo, register: function (name, fn) { C[name] = fn; }, onView: onView, whileVisible: whileVisible, onScroll: onScroll, reduced: RM };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { init(); }); else init();
})();
