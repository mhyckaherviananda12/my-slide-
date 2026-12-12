// Dasar antarmuka: ikon, pembantu DOM, jendela melayang, dialog, penyimpanan IndexedDB.
(function (g) {
  'use strict';
  var IC = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    save: '<path d="M5 3h11l4 4v13a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1zM8 3v5h7V3M8 21v-7h8v7"/>',
    undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 12" transform="translate(0 -4)"/>',
    redo: '<path d="M15 7l5 5-5 5M20 12H10a6 6 0 000 12" transform="translate(0 -4)"/>',
    present: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M10 8.5v3.5l3.5-1.75zM12 16v4M8 20h8"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.3 10.8l6.4-3.6M8.3 13.2l6.4 3.6"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    notes: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>',
    normal: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 15h18"/>',
    grid: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    paste: '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/>',
    cut: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16L19 3M16 16L5 3"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v11a1 1 0 001 1h3"/>',
    slidenew: '<rect x="3" y="5" width="15" height="11" rx="1.5"/><path d="M19 15v6M16 18h6"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 10h18M11 10v10"/>',
    dup: '<rect x="3" y="3" width="13" height="10" rx="1.5"/><rect x="8" y="9" width="13" height="10" rx="1.5" fill="#2b2b2b"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    shapes: '<rect x="3" y="12" width="9" height="9" rx="1"/><circle cx="16.5" cy="7.5" r="4.5"/><path d="M5 9l3-6 3 6z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
    textbox: '<rect x="3" y="4" width="18" height="16" rx="1.5" stroke-dasharray="3 2"/><path d="M8 9h8M12 9v7"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    hash: '<path d="M5 9h15M4 15h15M10 4L8 20M16 4l-2 16"/>',
    arrange: '<rect x="3" y="3" width="12" height="12" rx="1.5"/><rect x="9" y="9" width="12" height="12" rx="1.5" fill="#2b2b2b"/>',
    fill: '<path d="M5 12l7-8 7 8-6 7a2 2 0 01-3 0z"/><path d="M20 15s2 2.2 2 3.5a2 2 0 01-4 0c0-1.3 2-3.5 2-3.5z"/>',
    outline: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
    alL: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
    alC: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
    alR: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
    alJ: '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
    bullets: '<circle cx="5" cy="7" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="17" r="1.2"/><path d="M10 7h10M10 12h10M10 17h10"/>',
    numbers: '<path d="M10 7h10M10 12h10M10 17h10M4 5.5l1.5-1v4M4 12.5h2.5L4 15h2.5M4 17.5h2.5v1.5H4.5M4 19h2"/>',
    indent: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M4 9l3 3-3 3z"/>',
    outdent: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M7 9l-3 3 3 3z"/>',
    lnspc: '<path d="M10 6h10M10 12h10M10 18h10M5 5v14M3 7l2-2 2 2M3 17l2 2 2-2"/>',
    eraser: '<path d="M4 16l9-11 7 6-8 9H7zM9 20h11"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5v14l11-7z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    starf: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/>',
    sym: '<path d="M6 19h4v-2.5C7.5 15.5 6 13.5 6 11a6 6 0 1112 0c0 2.5-1.5 4.5-4 5.5V19h4"/>',
    bg: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 15l5-4 4 3 4-5 5 5"/>',
    size: '<rect x="4" y="6" width="16" height="12" rx="1"/><path d="M4 3v1M20 3v1M2 12h1M21 12h1"/>',
    theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 000 18c1.7 0 2-1.3 1.2-2.3-.9-1-.2-2.7 1.3-2.7H17a4 4 0 004-4 9 9 0 00-9-9z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>',
    font: '<path d="M5 19L11 5l6 14M7.5 14h7M19 7h2m-1-1v2"/>',
    trans: '<rect x="3" y="5" width="8" height="14" rx="1.5"/><rect x="13" y="5" width="8" height="14" rx="1.5" stroke-dasharray="3 2"/><path d="M10 12h4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sel: '<path d="M5 4l6 16 2-7 7-2z"/>',
    rot: '<path d="M20 12a8 8 0 11-3-6.2M20 4v5h-5"/>',
    flip: '<path d="M12 3v18M8 7L3 17h5zM16 7l5 10h-5z"/>',
    chart: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/>',
    smart: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="15" width="6" height="5" rx="1"/><rect x="15" y="15" width="6" height="5" rx="1"/><path d="M12 8v3M6 15v-4h12v4"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    audio: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    gridl: '<path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>',
    wand: '<path d="M4 20L16 8M15 4l1.5 1.5M19 8l1.5 1.5M12 3v2M3 12h2M19 12h2"/>',
    ruler: '<rect x="3" y="8" width="18" height="8" rx="1" transform="rotate(-20 12 12)"/>',
    morph: '<circle cx="8" cy="12" r="4"/><rect x="13" y="8" width="8" height="8" rx="1"/>'
  };
  function icon(n) { return IC[n] || ''; }
  function paintIcons(root) {
    (root || document).querySelectorAll('i[data-ic]').forEach(function (el) { if (!el.firstChild) el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icon(el.getAttribute('data-ic')) + '</svg>'; });
  }
  function el(tag, cls, html, attrs) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html;
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); return e;
  }
  function ic(name) { return '<i data-ic="' + name + '"></i>'; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- jendela melayang ----------
  var pop = null, popOwner = null, popCloseCb = null;
  function closePop() { var p = $('pop'); if (!p.hidden) { p.hidden = true; p.innerHTML = ''; if (popCloseCb) { var c = popCloseCb; popCloseCb = null; c(); } } popOwner = null; }
  function openPop(anchor, build, opts) {
    opts = opts || {};
    var p = $('pop');
    if (!p.hidden && popOwner === anchor) { closePop(); return; }
    closePop(); popOwner = anchor; p.innerHTML = ''; p.style.minWidth = opts.minWidth || ''; build(p, closePop); paintIcons(p); p.hidden = false;
    var r = anchor.getBoundingClientRect, rc = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : anchor, vw = innerWidth, vh = innerHeight;
    p.style.left = '0px'; p.style.top = '0px';
    var pr = p.getBoundingClientRect(), x = rc.left, y = rc.bottom + 4;
    if (x + pr.width > vw - 8) x = vw - 8 - pr.width; if (x < 8) x = 8;
    if (y + pr.height > vh - 8) { y = rc.top - pr.height - 4; if (y < 8) { y = 8; } }
    p.style.left = x + 'px'; p.style.top = y + 'px';
  }
  function menu(anchor, items) {
    openPop(anchor, function (p) {
      items.forEach(function (it) {
        if (it === '-') { p.appendChild(el('hr')); return; }
        if (it.h) { p.appendChild(el('h4', null, esc(it.h))); return; }
        var b = el('button', 'mi' + (it.on ? ' on' : ''), (it.ic ? ic(it.ic) : '') + '<span>' + esc(it.t) + '</span>');
        b.onclick = function () { closePop(); it.fn && it.fn(); }; p.appendChild(b);
      });
    });
  }
  document.addEventListener('pointerdown', function (e) {
    var p = $('pop'); if (p.hidden) return;
    if (p.contains(e.target) || (popOwner && popOwner.contains && popOwner.contains(e.target))) return;
    closePop();
  }, true);

  // ---------- warna ----------
  var PAL = ['000000', '404040', '7F7F7F', 'BFBFBF', 'FFFFFF', 'C00000', 'FF0000', 'FFC000', 'FFFF00', '92D050', '00B050', '00B0F0', '0070C0', '002060', '7030A0'];
  function themeColors() { var t = g.App && g.App.theme && g.App.theme(); return t ? ['dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'].map(function (k) { return t.colors[k]; }).filter(Boolean) : []; }
  function shade(hex, k) { var c = [0, 2, 4].map(function (i) { return parseInt(hex.substr(i, 2), 16); }); c = c.map(function (v) { return Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); }); return c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('').toUpperCase(); }
  function colorMenu(anchor, opts, cb) {
    openPop(anchor, function (p, close) {
      if (opts.none) { var n = el('button', 'mi', '<span>' + esc(opts.none) + '</span>'); n.onclick = function () { close(); cb(null); }; p.appendChild(n); }
      var tc = themeColors();
      if (tc.length) {
        p.appendChild(el('h4', null, 'Theme Colors'));
        var gr = el('div', 'cgrid'); gr.style.gridTemplateColumns = 'repeat(8,22px)';
        tc.forEach(function (h) { var b = el('button'); b.style.background = '#' + h; b.onclick = function () { close(); cb(h); }; gr.appendChild(b); });
        [0.8, 0.6, 0.4, -0.25, -0.5].forEach(function (k) { tc.forEach(function (h) { var s = shade(h, k), b = el('button'); b.style.background = '#' + s; b.onclick = function () { close(); cb(s); }; gr.appendChild(b); }); });
        p.appendChild(gr);
      }
      p.appendChild(el('h4', null, 'Standard Colors'));
      var g2 = el('div', 'cgrid'); g2.style.gridTemplateColumns = 'repeat(8,22px)';
      PAL.forEach(function (h) { var b = el('button'); b.style.background = '#' + h; b.onclick = function () { close(); cb(h); }; g2.appendChild(b); });
      p.appendChild(g2);
      var more = el('button', 'mi', '<span>More Colors…</span>');
      var inp = el('input'); inp.type = 'color'; inp.style.cssText = 'position:absolute;opacity:0;pointer-events:none;width:1px;height:1px';
      inp.onchange = function () { close(); cb(inp.value.slice(1).toUpperCase()); };
      more.onclick = function () { inp.click(); }; p.appendChild(more); p.appendChild(inp);
      if (g.App && g.App.eyedropper) { var eyd = el('button', 'mi', '<span>Eyedropper</span>'); eyd.onclick = function () { close(); g.App.eyedropper(cb); }; p.appendChild(eyd); }
    });
  }

  // ---------- dialog ----------
  function modal(build) {
    var back = $('modal'), box = $('modalBox'); box.innerHTML = ''; box.classList.remove('wide');
    function close() { back.hidden = true; box.innerHTML = ''; }
    build(box, close); paintIcons(box); back.hidden = false;
    back.onpointerdown = function (e) { if (e.target === back) close(); };
    return close;
  }
  function confirmBox(title, msg, okText, fn, danger) {
    modal(function (b, close) {
      b.appendChild(el('h3', null, esc(title))); b.appendChild(el('p', null, esc(msg)));
      var bt = el('div', 'btns'), c = el('button', 'btn', 'Cancel'), o = el('button', 'btn pri', esc(okText || 'OK'));
      c.onclick = close; o.onclick = function () { close(); fn(); }; bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
    });
  }
  function toast(msg, act, fn) {
    var t = el('div', null, esc(msg) + (act ? ' <b style="color:#f0704a;margin-left:12px;cursor:pointer">' + esc(act) + '</b>' : ''));
    t.style.cssText = 'position:fixed;left:50%;bottom:calc(60px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#444;color:#fff;padding:10px 18px;border-radius:22px;z-index:120;box-shadow:0 4px 18px rgba(0,0,0,.5);max-width:90vw';
    if (act) t.querySelector('b').onclick = function () { t.remove(); fn && fn(); };
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, act ? 5000 : 2400);
  }
  function busy(on, text) { $('busy').hidden = !on; if (text) $('busyText').textContent = text; }

  // ---------- IndexedDB ----------
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      try {
        var rq = indexedDB.open('myslide', 1);
        rq.onupgradeneeded = function () { var d = rq.result; if (!d.objectStoreNames.contains('docs')) d.createObjectStore('docs', { keyPath: 'id' }); };
        rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { rej(rq.error); };
      } catch (e) { rej(e); }
    });
    return dbp;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('docs', mode), s = t.objectStore('docs'), r = fn(s); t.oncomplete = function () { res(r && r.result); }; t.onerror = function () { rej(t.error); }; }); }); }
  var Store = {
    put: function (rec) { return tx('readwrite', function (s) { return s.put(rec); }); },
    get: function (id) { return tx('readonly', function (s) { return s.get(id); }); },
    all: function () { return tx('readonly', function (s) { return s.getAll(); }); },
    del: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); }
  };
  function fmtDate(t) { var d = new Date(t), n = new Date(); if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  g.UI = { IC: IC, icon: icon, paintIcons: paintIcons, el: el, ic: ic, $: $, esc: esc, openPop: openPop, closePop: closePop, menu: menu, colorMenu: colorMenu, modal: modal, confirmBox: confirmBox, toast: toast, busy: busy, Store: Store, fmtDate: fmtDate, uid: uid, shade: shade };
})(window);
