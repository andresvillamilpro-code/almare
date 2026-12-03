/* Vilmare v2 — site layer: language, rendered lists, intro sequence, video hero, animated type, parallax, cursor,
   photo rail, lightbox, films, request form. No dependencies. Kit runtime (motion.js) handles reveal / marquee / tilt / grow. */
(function () {
  'use strict';
  var A = window.VILMARE, d = document, w = window, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = w.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var lang = 'en';
  function t(k) { var v = A.t[lang][k]; return v === undefined ? A.t.en[k] : v; }
  function el(tag, attrs, text) {
    var n = d.createElement(tag), k;
    for (k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- animated type: words wrapped once per language change ---------- */
  function splitWords(n) {
    var text = n.textContent.trim(); n.setAttribute('aria-label', text); n.textContent = '';
    text.split(/\s+/).forEach(function (word, i, all) {
      var o = el('span', { 'class': 'w', 'aria-hidden': 'true' }), s = el('span', {}, word);
      o.style.setProperty('--i', i); o.appendChild(s); n.appendChild(o);
      if (i < all.length - 1) n.appendChild(d.createTextNode(' '));
    });
  }
  function indexChildren(n) { Array.prototype.forEach.call(n.children, function (c, i) { c.style.setProperty('--i', i); }); }

  /* ---------- language ---------- */
  function pickLang() {
    var q = /[?&#]lang=(en|es|fr)/.exec(location.search + location.hash), s = null;
    try { s = localStorage.getItem('vilmare-lang'); } catch (e) {}
    if (q) return q[1];
    if (s && A.t[s]) return s;
    if (A.defaultLang && A.t[A.defaultLang]) return A.defaultLang;
    var n = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return A.t[n] ? n : 'en';
  }
  function applyLang(l) {
    lang = l; root.lang = l;
    try { localStorage.setItem('vilmare-lang', l); } catch (e) {}
    var pgT = d.body.getAttribute('data-title'), pgD = d.body.getAttribute('data-desc');
    d.title = pgT ? t(pgT) + ' — Vilmare' : t('meta.title');
    var md = $('meta[name=description]'); if (md) md.setAttribute('content', t(pgD || 'meta.desc'));
    $$('[data-i18n]').forEach(function (n) { n.textContent = t(n.getAttribute('data-i18n')); });
    $$('[data-i18n-attr]').forEach(function (n) {
      n.getAttribute('data-i18n-attr').split(';').forEach(function (p) { var a = p.split(':'); n.setAttribute(a[0], t(a[1])); });
    });
    $$('[data-list]').forEach(function (ul) {
      ul.textContent = '';
      t(ul.getAttribute('data-list')).forEach(function (s) { ul.appendChild(el('li', {}, s)); });
    });
    $$('[data-pairs]').forEach(function (dl) {
      dl.textContent = '';
      t(dl.getAttribute('data-pairs')).forEach(function (p) {
        var x = el('div', {}); x.appendChild(el('dt', {}, p[0])); x.appendChild(el('dd', {}, p[1])); dl.appendChild(x);
      });
    });
    $$('.lines').forEach(indexChildren);
    $$('[data-split],[data-scrub]').forEach(splitWords);
    $$('[data-count]').forEach(function (n) { n.__final = n.textContent; });
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    $$('#gallery button').forEach(function (b) {
      var id = b.getAttribute('data-id'); $('img', b).alt = t('apt.alt')[id]; b.setAttribute('aria-label', t('apt.open') + ': ' + t('apt.alt')[id]);
    });
    $$('#cards .card').forEach(function (c) {
      var id = c.getAttribute('data-id'), x = t('exp.cards')[id];
      $('img', c).alt = t('exp.alt')[id]; $('h3', c).textContent = x[0]; $('p', c).textContent = x[1]; $('.card-cta', c).textContent = t('card.more');
    });
    if (A.contact.whatsapp) $$('[data-wa]').forEach(function (a) { a.href = 'https://wa.me/' + A.contact.whatsapp + '?text=' + encodeURIComponent(t('wa.msg')); a.target = '_blank'; a.rel = 'noopener'; });
    moreRender(); packsRender(); syncVideoLabels(); scrub();
  }

  /* ---------- rendered blocks ---------- */
  var gal = $('#gallery');
  if (gal && !gal.children.length) A.gallery.forEach(function (id, i) { /* skipped when the markup is already in the file */
    var b = el('button', { type: 'button', 'data-id': id, 'data-i': i, 'data-cur': 'view' });
    if (A.tall[id]) b.className = 'tall';
    var im = el('img', { src: `img/g-${id}.webp`, loading: 'lazy', alt: '', draggable: 'false' });
    im.width = A.tall[id] ? 1600 : 1600; im.height = A.tall[id] ? 2133 : 1200;
    b.appendChild(im); gal.appendChild(b);
  });
  var cards = $('#cards');
  if (cards && !cards.children.length) A.experiences.forEach(function (id) {
    var wrap = el('div', { 'class': 'card-w', 'data-mo-reveal': '' });
    var c = el('article', { 'class': 'card', 'data-id': id, 'data-mo-tilt': '4' });
    var im = el('img', { src: `img/x-${id}.webp`, loading: 'lazy', alt: '', 'data-pxi': '0.05' }); im.width = 1200; im.height = 900;
    var x = el('div', {}); x.appendChild(el('h3', {})); x.appendChild(el('p', {})); x.appendChild(el('button', { type: 'button', 'class': 'card-cta' }));
    c.appendChild(im); c.appendChild(x); wrap.appendChild(c); cards.appendChild(wrap);
  });
  if (!$('#credits').children.length) A.credits.forEach(function (c) {
    var li = el('li', {}), a = el('a', { href: c[3], rel: 'noopener' }, c[0]);
    li.appendChild(a); li.appendChild(d.createTextNode(' — ' + c[1] + ', ' + c[2] + ' (Wikimedia Commons, cropped)'));
    $('#credits').appendChild(li);
  });
  $$('h1 .ch').forEach(function (c, i) { c.style.setProperty('--i', i); });

  /* ---------- packages: rebuilt in the current language ---------- */
  var packs = $('#packs');
  function packsRender() {
    if (!packs) return;
    packs.textContent = '';
    t('pk.list').forEach(function (p, i) {
      var a = el('article', { 'class': 'pack' }), ul = el('ul', {});
      a.appendChild(el('p', { 'class': 'pack-meta' }, p[3])); a.appendChild(el('h3', {}, p[0])); a.appendChild(el('p', { 'class': 'pack-tag' }, p[1]));
      p[2].forEach(function (s) { ul.appendChild(el('li', {}, s)); }); a.appendChild(ul);
      a.appendChild(el('p', { 'class': 'pack-price' }, t('pk.price')));
      a.appendChild(el('a', { 'class': 'btn', href: 'reservar.html?plan=' + A.packages[i] }, t('pk.cta')));
      packs.appendChild(a);
    });
  }

  /* ---------- experience details: a card opens a short sheet ---------- */
  var xd = $('#xd'), xdFrom = null;
  if (xd && cards) {
    cards.addEventListener('click', function (e) {
      var c = e.target.closest('.card'); if (!c) return;
      var id = c.getAttribute('data-id'), x = t('exp.cards')[id], m = t('exp.more')[id], dl = $('#xdDl');
      xdFrom = $('.card-cta', c);
      $('#xdImg').src = $('img', c).src; $('#xdImg').alt = t('exp.alt')[id];
      $('#xdT').textContent = x[0]; $('#xdP').textContent = x[1]; dl.textContent = '';
      ['xd.dur', 'xd.how', 'xd.know'].forEach(function (k, i) { var r = el('div', {}); r.appendChild(el('dt', {}, t(k))); r.appendChild(el('dd', {}, m[i])); dl.appendChild(r); });
      $('#xdGo').href = 'reservar.html?plan=x-' + id;
      xd.showModal();
    });
    $('.lb-x', xd).addEventListener('click', function () { xd.close(); });
    xd.addEventListener('click', function (e) { if (e.target === xd) xd.close(); });
    xd.addEventListener('close', function () { if (xdFrom) xdFrom.focus(); });
  }

  /* ---------- know more: topic tabs ---------- */
  var moreTabs = $('#moreTabs'), morePanel = $('#morePanel'), moreI = 0;
  if (moreTabs) $('#moreBg').src = `img/k-${'boulevard'}.webp`;
  function moreShow(i, focus) {
    var tabs = t('more.tabs'); moreI = (i + tabs.length) % tabs.length; var x = tabs[moreI];
    $$('button', moreTabs).forEach(function (b, k) { b.setAttribute('aria-selected', String(k === moreI)); b.tabIndex = k === moreI ? 0 : -1; if (k === moreI && focus) b.focus(); });
    $('#moreBody').textContent = x[1];
    var md = $('#moreMedia'); md.textContent = ''; md.className = 'more-media n' + x[3].length;
    x[3].forEach(function (m) {
      var f = el('figure', {}), im = el('img', { src: `img/k-${m[0]}.webp`, alt: m[1], loading: 'lazy' }); im.width = 1100; im.height = 688;
      f.appendChild(im); f.appendChild(el('figcaption', {}, m[1])); md.appendChild(f);
    });
    var st = $('#moreStats'); st.textContent = '';
    x[2].forEach(function (p) { var w2 = el('div', {}); w2.appendChild(el('dt', {}, p[0])); w2.appendChild(el('dd', {}, p[1])); st.appendChild(w2); });
    morePanel.setAttribute('aria-labelledby', 'moreTab' + moreI);
    morePanel.classList.remove('swap'); void morePanel.offsetWidth; morePanel.classList.add('swap');
  }
  function moreRender() {
    if (!moreTabs) return;
    moreTabs.textContent = '';
    t('more.tabs').forEach(function (x, i) {
      var b = el('button', { type: 'button', role: 'tab', id: 'moreTab' + i, 'aria-controls': 'morePanel' }, x[0]);
      b.addEventListener('click', function () { moreShow(i, false); });
      moreTabs.appendChild(b);
    });
    moreShow(moreI, false);
  }
  if (moreTabs) moreTabs.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); moreShow(moreI + 1, true); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); moreShow(moreI - 1, true); }
  });

  /* ---------- header: menu, language, hide on scroll down ---------- */
  var hdr = $('.hdr'), burger = $('.burger');
  function menu(open) { hdr.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', String(open)); }
  burger.addEventListener('click', function () { menu(!hdr.classList.contains('is-open')); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { applyLang(b.getAttribute('data-lang')); }); });
  hdr.addEventListener('focusin', function () { hdr.classList.remove('hide'); });

  /* ---------- videos: play only while visible; each has its own pause control ---------- */
  var vids = [];
  function syncVideoLabels() {
    vids.forEach(function (v) { v.btn.setAttribute('aria-label', t(v.off ? 'film.play' : 'film.pause')); });
  }
  $$('[data-vid]').forEach(function (box) {
    var v = $('video', box), b = $('.vp', box), s = { btn: b, off: reduced, seen: false };
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    if (v.hasAttribute('data-src-l')) {
      var portrait = w.innerHeight > w.innerWidth * 1.1;
      v.poster = portrait ? v.getAttribute('data-poster-p') : v.poster;
      if (!reduced) v.autoplay = true; /* declarative muted autoplay is the path Safari allows most reliably */
      v.src = v.getAttribute(portrait ? 'data-src-p' : 'data-src-l');
    }
    function sync() {
      b.classList.toggle('is-paused', s.off);
      if (!s.off && s.seen && !d.hidden) { var p = v.play(); if (p && p.catch) p.catch(function () { blocked = true; }); } else v.pause();
    }
    b.addEventListener('click', function () { s.off = !s.off; s.seen = true; sync(); syncVideoLabels(); });
    if ('IntersectionObserver' in w) new IntersectionObserver(function (en) { s.seen = en[0].isIntersecting; sync(); }, { threshold: 0.2 }).observe(box);
    else { s.seen = true; }
    d.addEventListener('visibilitychange', sync);
    s.sync = sync; vids.push(s); sync();
  });

  /* a browser that refuses silent autoplay (some Safari settings, Low Power Mode) starts the films at the first touch */
  var blocked = false;
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) {
    d.addEventListener(ev, function () { if (blocked) { blocked = false; vids.forEach(function (x) { x.sync(); }); } }, { passive: true });
  });

  /* ---------- in-view states: split headings, image wipes, line lists, counters ---------- */
  function countUp(n) {
    var fin = n.__final || n.textContent, m = /\d[\d.,   ]*\d|\d/.exec(fin);
    if (!m || reduced) return;
    var raw = m[0], digits = raw.replace(/\D/g, ''), target = parseInt(digits, 10), sep = (/[^\d]/.exec(raw) || [''])[0];
    var from = target > 1500 ? target - 60 : 0, t0 = null, dur = 1900;
    function fmt(v) { var s = String(v); return sep && s.length > 3 ? s.slice(0, -3) + sep + s.slice(-3) : s; }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = clamp((ts - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      n.textContent = p < 1 ? fin.replace(raw, fmt(Math.round(from + (target - from) * e))) : (n.__final || fin);
      if (p < 1) w.requestAnimationFrame(step);
    }
    w.requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting && e.boundingClientRect.bottom >= 0) return;
        io.unobserve(e.target); e.target.classList.add('in');
        var row = e.target.closest('.films,.reel'); if (row && w.innerWidth < 561) $$('.rv', row).forEach(function (f) { f.classList.add('in'); io.unobserve(f); });
        if (e.target.hasAttribute('data-count') && e.isIntersecting) countUp(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
    $$('[data-split],.rv,.lines,[data-count]').forEach(function (n) { io.observe(n); });
  } else $$('[data-split],.rv,.lines').forEach(function (n) { n.classList.add('in'); });

  /* ---------- one scroll loop: hero drift, statement words, parallax, header, footer wordmark ---------- */
  var heroCard = $('.hero-card'), heroMedia = $('.hero-media'), hero = $('#hero'), statement = $('[data-scrub]'), mega = $('.mega');
  var pxEls = $$('[data-px]'), pxImgs = $$('[data-pxi]'), lastY = 0, ticking = false;
  function scrub() {
    if (!statement) return;
    var r = statement.getBoundingClientRect(), vh = w.innerHeight, words = $$('.w>span', statement);
    var p = clamp((vh * 0.86 - r.top) / (vh * 0.5 + r.height), 0, 1);
    words.forEach(function (s, i) { s.style.setProperty('--o', clamp(p * (words.length + 3) - i, 0, 1).toFixed(2)); });
  }
  function frame() {
    ticking = false;
    var y = w.scrollY, vh = w.innerHeight;
    if (y > 80 && y > lastY + 4) hdr.classList.add('hide'); else if (y < lastY - 4 || y <= 80) hdr.classList.remove('hide');
    lastY = y;
    if (reduced) return;
    if (heroCard && y < vh * 1.1) {
      var hp = clamp(y / vh, 0, 1);
      heroCard.style.setProperty('--hy', (hp * -90).toFixed(1) + 'px'); heroCard.style.setProperty('--ho', (1 - hp * 1.5).toFixed(3));
      heroMedia.style.setProperty('--hs', (1 + hp * 0.12).toFixed(4));
    }
    scrub();
    pxEls.forEach(function (n) {
      var r = n.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      n.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) * parseFloat(n.getAttribute('data-px'))).toFixed(1) + 'px');
    });
    pxImgs.forEach(function (n) {
      var r = n.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      n.style.translate = '0 ' + ((r.top + r.height / 2 - vh / 2) * -parseFloat(n.getAttribute('data-pxi'))).toFixed(1) + 'px';
    });
    if (mega) { var mr = mega.getBoundingClientRect(); if (mr.top < vh) mega.style.setProperty('--my', (clamp((mr.top - vh * 0.4) / vh, 0, 1) * 70).toFixed(1) + 'px'); }
  }
  function onScroll() { if (!ticking) { ticking = true; w.requestAnimationFrame(frame); } }
  w.addEventListener('scroll', onScroll, { passive: true }); w.addEventListener('resize', onScroll);

  /* ---------- pointer: cursor that reacts, buttons that lean toward it ---------- */
  if (fine && !reduced) {
    var cur = $('.cur'), curText = $('span', cur), cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
    var loop = function () {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2; cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? w.requestAnimationFrame(loop) : 0;
    };
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      tx = e.clientX; ty = e.clientY;
      if (!cur.classList.contains('on')) { cx = tx; cy = ty; cur.classList.add('on'); }
      var big = e.target.closest('[data-cur]'), link = !big && e.target.closest('a,button,summary,label,input,textarea');
      cur.classList.toggle('big', !!big); cur.classList.toggle('link', !!link);
      if (big) curText.textContent = t('cur.' + big.getAttribute('data-cur'));
      if (!raf) raf = w.requestAnimationFrame(loop);
    });
    d.addEventListener('pointerleave', function () { cur.classList.remove('on'); });
    $$('.btn,.arrow').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- photo rail: native scroller + drag, arrows, keys, progress ---------- */
  var railBar = $('.rail-bar i'), down = false, moved = 0, startX = 0, startL = 0;
  function railProgress() {
    if (!gal) return;
    var max = gal.scrollWidth - gal.clientWidth;
    railBar.style.setProperty('--rp', (max > 0 ? clamp(0.08 + 0.92 * gal.scrollLeft / max, 0, 1) : 1).toFixed(3));
  }
  function railStep(dir) { gal.scrollBy({ left: dir * Math.min(gal.clientWidth * 0.8, 900), behavior: reduced ? 'auto' : 'smooth' }); }
  if (gal) {
  gal.addEventListener('scroll', railProgress, { passive: true });
  $('.arrow.prev').addEventListener('click', function () { railStep(-1); });
  $('.arrow.next').addEventListener('click', function () { railStep(1); });
  gal.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') railStep(1); else if (e.key === 'ArrowLeft') railStep(-1); });
  gal.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = 0; startX = e.clientX; startL = gal.scrollLeft; });
  w.addEventListener('pointermove', function (e) {
    if (!down) return;
    moved = Math.abs(e.clientX - startX);
    if (moved > 6) { gal.classList.add('drag'); gal.scrollLeft = startL - (e.clientX - startX); }
  });
  w.addEventListener('pointerup', function () { if (!down) return; down = false; setTimeout(function () { gal.classList.remove('drag'); }, 0); });
  }

  /* ---------- booking shortcuts: experience cards tick their interest; phone bar shows between hero and form ---------- */
  /* on a narrow screen the map opens centred on Vilmare instead of on the coast */
  var mapScroll = $('.map-scroll'), homeDot = $('.m-dot');
  if (mapScroll && homeDot) { var mx = parseFloat(homeDot.getAttribute('cx')) / 1300; mapScroll.scrollLeft = Math.max(0, mx * mapScroll.scrollWidth - mapScroll.clientWidth / 2); }
  var bar = $('#bar'), heroSeen = true, endSeen = false;
  function barSync() { bar.classList.toggle('show', !heroSeen && !endSeen); }
  if ('IntersectionObserver' in w) {
    var reqSec = $('#request'), firstSec = $('#main').firstElementChild;
    if (reqSec) heroSeen = true; /* the booking page is the form: no bar over it */
    else new IntersectionObserver(function (en) { heroSeen = en[0].isIntersecting; barSync(); }, { threshold: 0.15 }).observe(firstSec);
    var endIO = new IntersectionObserver(function (en) { endSeen = en[0].isIntersecting; barSync(); }, { threshold: 0.05 });
    endIO.observe($('.ftr'));
  }

  /* ---------- lightbox ---------- */
  var lb = $('#lb'), lbImg = $('#lbImg'), li = 0, opener = null;
  if (lb && gal) {
  function show(i) {
    li = (i + A.gallery.length) % A.gallery.length; var id = A.gallery[li];
    lbImg.src = $('img', gal.children[li]).src; lbImg.alt = t('apt.alt')[id];
  }
  gal.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || moved > 6) return;
    opener = b; show(+b.getAttribute('data-i')); lb.showModal();
  });
  $('.lb-x').addEventListener('click', function () { lb.close(); });
  $('.lb-prev').addEventListener('click', function () { show(li - 1); });
  $('.lb-next').addEventListener('click', function () { show(li + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(li + 1); else if (e.key === 'ArrowLeft') show(li - 1); });
  lb.addEventListener('close', function () { if (opener) opener.focus(); });
  }

  /* ---------- request form: composes a message on the device, sends nothing by itself ---------- */
  var form = $('#reqForm'), err = $('#reqErr'), done = $('#done'), msgBox = $('#doneMsg');
  if (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, name = f.name.value.trim(), a = f['in'].value, b = f.out.value;
    err.textContent = '';
    f.name.removeAttribute('aria-invalid'); f.out.removeAttribute('aria-invalid');
    if (!name) { err.textContent = t('req.err.name'); f.name.setAttribute('aria-invalid', 'true'); f.name.focus(); return; }
    if (a && b && b <= a) { err.textContent = t('req.err.dates'); f.out.setAttribute('aria-invalid', 'true'); f.out.focus(); return; }
    var ints = $$('input[name=int]:checked', form).map(function (c) { return t(c.value); });
    var lines = [t('msg.hello'), '', t('msg.name') + ': ' + name, t('msg.dates') + ': ' + (a || b ? (a || '?') + ' → ' + (b || '?') : t('msg.flex'))];
    if (f.guests.value) lines.push(t('msg.guests') + ': ' + f.guests.value);
    if (ints.length) lines.push(t('msg.int') + ': ' + ints.join(', '));
    if (f.msg.value.trim()) lines.push(t('msg.note') + ': ' + f.msg.value.trim());
    var text = lines.join('\n'), enc = encodeURIComponent(text), c = A.contact;
    msgBox.textContent = text;
    var wa = $('#doneWa'), mail = $('#doneMail');
    wa.hidden = !c.whatsapp; mail.hidden = !c.email;
    if (c.whatsapp) { wa.href = 'https://wa.me/' + c.whatsapp + '?text=' + enc; wa.target = '_blank'; wa.rel = 'noopener'; }
    if (c.email) mail.href = 'mailto:' + c.email + '?subject=Vilmare&body=' + enc;
    $('#donePending').hidden = !!(c.whatsapp || c.email);
    done.showModal();
  });
  $('#doneCopy').addEventListener('click', function () {
    var b = this, ok = function () { b.textContent = t('req.copied'); };
    var sel = function () { var r = d.createRange(); r.selectNodeContents(msgBox); var s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(msgBox.textContent).then(ok, sel); else sel();
  });
  $('#doneClose').addEventListener('click', function () { done.close(); });
  done.addEventListener('close', function () { $('#doneCopy').textContent = t('req.copy'); $('button[type=submit]', form).focus(); });
  }

  /* ---------- start: language, then the intro sequence hands over to the hero ---------- */
  applyLang(pickLang());
  /* arriving from a package or an experience: the form already says which one */
  var pm = /[?&]plan=([\w-]+)/.exec(location.search), rf = $('#reqForm');
  if (rf && pm) {
    var pi = A.packages.indexOf(pm[1]), xi = pm[1].slice(0, 2) === 'x-' ? t('exp.cards')[pm[1].slice(2)] : null;
    var tick = function (v) { var b = $('input[value="' + v + '"]', rf); if (b) b.checked = true; };
    if (pi > -1) { rf.elements.msg.value = t('pk.ask') + ': ' + t('pk.list')[pi][0]; tick('req.i2'); tick('req.i5'); }
    else if (xi) { rf.elements.msg.value = t('xd.ask') + ': ' + xi[0]; tick('req.i4'); }
    else if (pm[1] === 'tours') tick('req.i4');
  }
  railProgress(); frame();
  var seen = false; try { seen = sessionStorage.getItem('vilmare-intro') === '1'; sessionStorage.setItem('vilmare-intro', '1'); } catch (e) {}
  setTimeout(function () { root.classList.add('ready'); }, reduced ? 0 : seen ? 60 : 1900);
})();
