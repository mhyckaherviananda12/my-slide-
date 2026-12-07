// My Slide, penyunting presentasi offline. Semua data disimpan di perangkat.
(function () {
  'use strict';
  var KEY = 'myslide.v1';
  var W = 960, H = 540;
  var FONT = 'system-ui,"Segoe UI",Roboto,Arial,sans-serif';

  var THEMES = [
    { id: 'oranye', nama: 'Oranye', bg: '#ffffff', judul: '#D35230', teks: '#2b2b2b', aksen: '#D35230' },
    { id: 'malam', nama: 'Malam', bg: '#1c1f2b', judul: '#ffffff', teks: '#d8dbe8', aksen: '#ff8a65' },
    { id: 'laut', nama: 'Laut', bg: '#eef6fb', judul: '#0b5394', teks: '#1d2a36', aksen: '#1e88e5' },
    { id: 'hutan', nama: 'Hutan', bg: '#f1f7ee', judul: '#2e7d32', teks: '#22301f', aksen: '#43a047' },
    { id: 'ungu', nama: 'Senja', bg: '#fbf3ff', judul: '#6a1b9a', teks: '#2a2030', aksen: '#ab47bc' },
    { id: 'polos', nama: 'Polos', bg: '#ffffff', judul: '#111111', teks: '#333333', aksen: '#555555' }
  ];
  var PALET = ['#000000', '#555555', '#9e9e9e', '#ffffff', '#D35230', '#f57c00',
    '#fbc02d', '#43a047', '#00897b', '#1e88e5', '#3949ab', '#8e24aa',
    '#d81b60', '#e53935', '#6d4c41', '#0b5394', '#2e7d32', '#ffcdd2'];

  var db = { decks: [] };
  var deck = null, cur = 0, selId = null, editing = null;
  var undoS = [], redoS = [], lastSnap = '';
  var sc = 1;
  var lastTap = { id: null, t: 0 };
  var op = null;
  var saveTimer = null;

  function $(id) { return document.getElementById(id); }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function themeOf(d) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === d.theme) return THEMES[i]; return THEMES[0]; }
  function toast(msg, actionLabel, fn) {
    var box = $('toastbox');
    box.innerHTML = '';
    var t = document.createElement('div'); t.className = 'toast';
    var s = document.createElement('span'); s.textContent = msg; t.appendChild(s);
    if (actionLabel) {
      var b = document.createElement('button'); b.textContent = actionLabel;
      b.onclick = function () { box.innerHTML = ''; fn(); };
      t.appendChild(b);
    }
    box.appendChild(t);
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { if (t.parentNode) t.remove(); }, actionLabel ? 5000 : 2200);
  }

  // ---------- penyimpanan ----------
  function load() {
    try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.decks) db = j; } catch (e) { }
  }
  function saveNow() {
    clearTimeout(saveTimer);
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { toast('Penyimpanan penuh. Simpan cadangan lalu hapus presentasi lama.'); }
  }
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }

  // ---------- tata letak dan data awal ----------
  function txt(x, y, w, h, text, size, color, bold, align) {
    return { id: uid(), t: 'text', x: x, y: y, w: w, h: h, text: text, size: size, bold: !!bold, italic: false, color: color, align: align || 'left', fill: null };
  }
  function shp(shape, x, y, w, h, fill) { return { id: uid(), t: 'shape', shape: shape, x: x, y: y, w: w, h: h, fill: fill }; }
  function layoutEls(kind, th) {
    var a = th.aksen;
    if (kind === 'judul') return [
      shp('rect', 0, 500, W, 40, a),
      txt(100, 160, 760, 130, 'Judul presentasi', 60, th.judul, true, 'center'),
      shp('rect', 400, 300, 160, 6, a),
      txt(100, 330, 760, 70, 'Subjudul atau nama kamu', 28, th.teks, false, 'center')];
    if (kind === 'isi') return [
      shp('rect', 0, 0, 24, H, a),
      txt(60, 36, 840, 80, 'Judul slide', 42, th.judul, true),
      shp('rect', 68, 118, 120, 5, a),
      txt(60, 145, 840, 340, '• Poin pertama\n• Poin kedua\n• Poin ketiga', 28, th.teks)];
    if (kind === 'dua') return [
      shp('rect', 0, 0, 24, H, a),
      txt(60, 36, 840, 80, 'Judul slide', 42, th.judul, true),
      shp('rect', 68, 118, 120, 5, a),
      txt(60, 145, 410, 340, '• Sisi kiri\n• Poin kedua', 26, th.teks),
      txt(490, 145, 410, 340, '• Sisi kanan\n• Poin kedua', 26, th.teks)];
    return [];
  }
  var LAYOUTS = [['judul', 'Judul'], ['isi', 'Judul dan isi'], ['dua', 'Dua kolom'], ['kosong', 'Kosong']];
  function newSlide(kind, th) { return { id: uid(), bg: null, notes: '', els: layoutEls(kind, th) }; }
  function newDeck(themeId) {
    var d = { id: uid(), name: 'Presentasi baru', theme: themeId, upd: Date.now(), slides: [] };
    var th = themeOf(d);
    d.slides.push(newSlide('judul', th), newSlide('isi', th));
    return d;
  }

  // ---------- penggambar ----------
  var CLIP = {
    triangle: 'polygon(50% 0,100% 100%,0 100%)',
    arrow: 'polygon(0 30%,60% 30%,60% 8%,100% 50%,60% 92%,60% 70%,0 70%)',
    star: 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)'
  };
  function mkEl(e) {
    var d = document.createElement('div');
    d.className = 'sl-el ' + (e.t === 'image' ? 'img' : e.t);
    d.dataset.id = e.id;
    d.style.left = e.x + 'px'; d.style.top = e.y + 'px'; d.style.width = e.w + 'px'; d.style.height = e.h + 'px';
    if (e.t === 'text') {
      d.textContent = e.text;
      d.style.fontFamily = FONT; d.style.fontSize = e.size + 'px';
      d.style.fontWeight = e.bold ? '700' : '400'; d.style.fontStyle = e.italic ? 'italic' : 'normal';
      d.style.color = e.color; d.style.textAlign = e.align;
      if (e.fill) d.style.background = e.fill;
    } else if (e.t === 'shape') {
      d.style.background = e.fill || '#ccc';
      if (e.shape === 'ellipse') d.style.borderRadius = '50%';
      else if (e.shape === 'rect') d.style.borderRadius = e.h <= 12 ? '4px' : '10px';
      else if (CLIP[e.shape]) d.style.clipPath = CLIP[e.shape];
    } else if (e.t === 'image') {
      var im = document.createElement('img'); im.src = e.src; im.alt = ''; d.appendChild(im);
    }
    return d;
  }
  function fillSlide(host, s, dk) {
    host.innerHTML = '';
    host.style.background = s.bg || themeOf(dk).bg;
    for (var i = 0; i < s.els.length; i++) host.appendChild(mkEl(s.els[i]));
  }
  // pratinjau kecil berskala
  function preview(pv, s, dk) {
    var inner = document.createElement('div');
    inner.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;pointer-events:none';
    fillSlide(inner, s, dk);
    pv.innerHTML = ''; pv.appendChild(inner); pv._in = inner;
  }
  function fitPreviews() {
    var l = document.querySelectorAll('.pv');
    for (var i = 0; i < l.length; i++) {
      var p = l[i]; if (!p._in) continue;
      var w = p.clientWidth; if (!w) continue;
      p._in.style.transform = 'scale(' + (w / W) + ')';
    }
  }

  // ---------- beranda ----------
  function renderHome() {
    var th = $('themes'); th.innerHTML = '';
    THEMES.forEach(function (t) {
      var c = document.createElement('button'); c.className = 'card'; c.style.padding = '0'; c.style.textAlign = 'left'; c.style.color = 'inherit'; c.style.font = 'inherit';
      var pv = document.createElement('div'); pv.className = 'pv';
      var d = { theme: t.id };
      preview(pv, newSlide('judul', t), d);
      var m = document.createElement('div'); m.className = 'meta';
      m.innerHTML = '<span class="nm"></span>'; m.firstChild.textContent = 'Tema ' + t.nama;
      c.appendChild(pv); c.appendChild(m);
      c.onclick = function () { var nd = newDeck(t.id); db.decks.push(nd); saveNow(); openDeck(nd.id); };
      th.appendChild(c);
    });
    var box = $('decks'); box.innerHTML = '';
    var list = db.decks.slice().sort(function (a, b) { return b.upd - a.upd; });
    if (!list.length) {
      var e = document.createElement('div'); e.className = 'empty';
      e.textContent = 'Belum ada presentasi. Pilih salah satu tema di atas untuk mulai, atau buka berkas cadangan.';
      box.appendChild(e);
    }
    list.forEach(function (d) {
      var c = document.createElement('div'); c.className = 'card';
      var pv = document.createElement('div'); pv.className = 'pv';
      if (d.slides[0]) preview(pv, d.slides[0], d);
      var m = document.createElement('div'); m.className = 'meta';
      var nm = document.createElement('div'); nm.style.minWidth = '0'; nm.style.flex = '1';
      var n1 = document.createElement('div'); n1.className = 'nm'; n1.textContent = d.name;
      var n2 = document.createElement('div'); n2.className = 'sub';
      n2.textContent = d.slides.length + ' slide, diubah ' + new Date(d.upd).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      nm.appendChild(n1); nm.appendChild(n2);
      var mo = document.createElement('button'); mo.className = 'icon more'; mo.textContent = '⋮'; mo.setAttribute('aria-label', 'Menu presentasi');
      mo.onclick = function (ev) { ev.stopPropagation(); deckMenu(d); };
      m.appendChild(nm); m.appendChild(mo);
      c.appendChild(pv); c.appendChild(m);
      c.onclick = function () { openDeck(d.id); };
      box.appendChild(c);
    });
    fitPreviews();
  }
  function deckMenu(d) {
    openSheet(d.name, [
      ['Buka', function () { openDeck(d.id); }],
      ['Gandakan', function () { var c = clone(d); c.id = uid(); c.name = d.name + ' salinan'; c.upd = Date.now(); db.decks.push(c); saveNow(); renderHome(); }],
      ['Simpan cadangan', function () { backup([d]); }],
      ['Hapus', function () {
        var i = db.decks.indexOf(d); db.decks.splice(i, 1); saveNow(); renderHome();
        toast('Presentasi dihapus', 'Urungkan', function () { db.decks.push(d); saveNow(); renderHome(); });
      }, true]
    ]);
  }

  // ---------- lembar dialog ----------
  var sheetOpen = false;
  function closeSheet() { $('sheet').classList.add('hidden'); $('sheet').innerHTML = ''; sheetOpen = false; }
  function openSheet(title, items, custom) {
    var s = $('sheet'); s.innerHTML = ''; s.classList.remove('hidden'); sheetOpen = true;
    var box = document.createElement('div'); box.className = 'box';
    var h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
    if (items) items.forEach(function (it) {
      var b = document.createElement('button'); b.className = 'item' + (it[2] ? ' danger' : ''); b.textContent = it[0];
      b.onclick = function () { closeSheet(); it[1](); };
      box.appendChild(b);
    });
    if (custom) custom(box);
    s.appendChild(box);
    s.onclick = function (ev) { if (ev.target === s) closeSheet(); };
  }
  function colorSheet(title, allowNone, cb) {
    openSheet(title, null, function (box) {
      var g = document.createElement('div'); g.className = 'sw';
      var list = allowNone ? [null].concat(PALET) : PALET;
      list.forEach(function (c) {
        var b = document.createElement('button');
        b.style.background = c || 'repeating-linear-gradient(45deg,#ddd,#ddd 4px,#fff 4px,#fff 8px)';
        b.setAttribute('aria-label', c || 'Tanpa warna');
        b.onclick = function () { closeSheet(); cb(c); };
        g.appendChild(b);
      });
      box.appendChild(g);
    });
  }

  // ---------- penyunting ----------
  function slideNow() { return deck.slides[cur]; }
  function elNow() { var s = slideNow(); for (var i = 0; i < s.els.length; i++) if (s.els[i].id === selId) return s.els[i]; return null; }
  function snap() { return JSON.stringify({ s: deck.slides, i: cur }); }
  function commit() {
    undoS.push(lastSnap); if (undoS.length > 60) undoS.shift();
    redoS = []; lastSnap = snap(); deck.upd = Date.now(); save(); renderEditor();
  }
  function restore(str) { var o = JSON.parse(str); deck.slides = o.s; cur = Math.min(o.i, o.s.length - 1); selId = null; editing = null; deck.upd = Date.now(); save(); renderEditor(); }
  function undo() { if (!undoS.length) return; redoS.push(snap()); restore(undoS.pop()); lastSnap = snap(); }
  function redo() { if (!redoS.length) return; undoS.push(snap()); restore(redoS.pop()); lastSnap = snap(); }

  function openDeck(id) {
    for (var i = 0; i < db.decks.length; i++) if (db.decks[i].id === id) deck = db.decks[i];
    cur = 0; selId = null; editing = null; undoS = []; redoS = []; lastSnap = snap();
    $('home').classList.add('hidden'); $('editor').classList.remove('hidden');
    $('deckTitle').value = deck.name;
    renderEditor(); fitStage();
  }
  function closeDeck() {
    stopEdit(); saveNow(); deck = null;
    $('editor').classList.add('hidden'); $('home').classList.remove('hidden');
    renderHome();
  }

  function fitStage() {
    if (!deck) return;
    var w = $('stagewrap'), aw = w.clientWidth - 24, ah = w.clientHeight - 24;
    if (aw < 50 || ah < 50) return;
    var sw = Math.min(aw, ah * 16 / 9);
    $('stage').style.width = sw + 'px'; $('stage').style.height = (sw * 9 / 16) + 'px';
    sc = sw / W; $('slide').style.transform = 'scale(' + sc + ')';
    updateSel();
  }

  function renderEditor() {
    if (!deck) return;
    var s = slideNow();
    fillSlide($('slide'), s, deck);
    updateSel();
    var tb = $('thumbs'); tb.innerHTML = '';
    var phone = window.innerWidth < 700;
    deck.slides.forEach(function (sl, i) {
      var b = document.createElement('div'); b.className = 'th' + (i === cur ? ' on' : ''); b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Slide ' + (i + 1));
      var pv = document.createElement('div'); pv.className = 'pv'; preview(pv, sl, deck);
      var no = document.createElement('span'); no.className = 'no'; no.textContent = i + 1;
      var mv = document.createElement('div'); mv.className = 'mv';
      var up = document.createElement('button'); up.textContent = phone ? '←' : '↑'; up.setAttribute('aria-label', 'Geser lebih awal');
      var dn = document.createElement('button'); dn.textContent = phone ? '→' : '↓'; dn.setAttribute('aria-label', 'Geser lebih akhir');
      up.onclick = function (ev) { ev.stopPropagation(); moveSlide(i, -1); };
      dn.onclick = function (ev) { ev.stopPropagation(); moveSlide(i, 1); };
      mv.appendChild(up); mv.appendChild(dn);
      b.appendChild(pv); b.appendChild(no); b.appendChild(mv);
      b.onclick = function () { stopEdit(); cur = i; selId = null; renderEditor(); };
      tb.appendChild(b);
    });
    fitPreviews();
    var on = tb.querySelector('.th.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    $('btnUndo').disabled = !undoS.length; $('btnRedo').disabled = !redoS.length;
  }
  function moveSlide(i, d) {
    var j = i + d; if (j < 0 || j >= deck.slides.length) return;
    var t = deck.slides[i]; deck.slides[i] = deck.slides[j]; deck.slides[j] = t; cur = j; commit();
  }
  function addSlide(kind) {
    var ns = newSlide(kind, themeOf(deck)); deck.slides.splice(cur + 1, 0, ns); cur = cur + 1; selId = null; commit();
  }
  function delSlide() {
    if (deck.slides.length === 1) { deck.slides[0].els = []; selId = null; commit(); toast('Isi slide dikosongkan', 'Urungkan', undo); return; }
    deck.slides.splice(cur, 1); if (cur >= deck.slides.length) cur = deck.slides.length - 1; selId = null; commit();
    toast('Slide dihapus', 'Urungkan', undo);
  }
  function dupSlide() {
    var c = clone(slideNow()); c.id = uid(); c.els.forEach(function (e) { e.id = uid(); });
    deck.slides.splice(cur + 1, 0, c); cur++; selId = null; commit();
  }

  // pilihan, geser, ubah ukuran
  function updateSel() {
    var sl = $('slide');
    var old = sl.querySelectorAll('.selbox,.hd'); for (var i = 0; i < old.length; i++) old[i].remove();
    var e = elNow();
    if (e && !editing) {
      var b = document.createElement('div'); b.className = 'selbox';
      b.style.cssText = 'left:' + e.x + 'px;top:' + e.y + 'px;width:' + e.w + 'px;height:' + e.h + 'px;border-width:' + (2 / sc) + 'px';
      sl.appendChild(b);
      var pts = { nw: [e.x, e.y], ne: [e.x + e.w, e.y], sw: [e.x, e.y + e.h], se: [e.x + e.w, e.y + e.h] };
      for (var k in pts) {
        var h = document.createElement('div'); h.className = 'hd'; h.dataset.h = k;
        var z = 1 / sc;
        h.style.cssText = 'left:' + pts[k][0] + 'px;top:' + pts[k][1] + 'px;transform:scale(' + z + ')';
        sl.appendChild(h);
      }
    } else if (!e) selId = null;
    updateTools();
  }
  function updateTools() {
    var e = elNow();
    $('rowInsert').classList.toggle('hidden', !!e);
    $('rowProps').classList.toggle('hidden', !e);
    if (!e) return;
    var isT = e.t === 'text', isS = e.t === 'shape';
    ['pSmall', 'pBig', 'pBold', 'pItalic', 'pAlign', 'pColor'].forEach(function (id) { $(id).classList.toggle('hidden', !isT); });
    $('pFill').classList.toggle('hidden', !(isT || isS));
    $('pBold').classList.toggle('on', !!e.bold); $('pItalic').classList.toggle('on', !!e.italic);
  }

  var slideEl = null;
  function bindStage() {
    slideEl = $('slide');
    slideEl.addEventListener('pointerdown', function (ev) {
      if (editing && ev.target.closest('[contenteditable=true]')) return;
      var hd = ev.target.closest('.hd'), d = ev.target.closest('.sl-el');
      if (hd) return begin('resize', hd.dataset.h, elNow(), ev);
      if (d) {
        var m = null, s = slideNow();
        for (var i = 0; i < s.els.length; i++) if (s.els[i].id === d.dataset.id) m = s.els[i];
        if (!m) return;
        if (editing) stopEdit();
        var was = selId === m.id; selId = m.id; if (!was) updateSel();
        return begin('move', null, m, ev, was);
      }
      if (editing) stopEdit();
      if (selId) { selId = null; updateSel(); }
    });
    slideEl.addEventListener('pointermove', function (ev) {
      if (!op) return;
      var dx = (ev.clientX - op.sx) / sc, dy = (ev.clientY - op.sy) / sc;
      if (!op.moved && Math.abs(dx * sc) + Math.abs(dy * sc) < 6) return;
      op.moved = true;
      var e = op.m, o = op.o;
      if (op.kind === 'move') { e.x = Math.round(o.x + dx); e.y = Math.round(o.y + dy); }
      else {
        var x = o.x, y = o.y, w = o.w, h = o.h, hh = op.h;
        if (e.t === 'image') {
          var r = o.w / o.h, sx = hh.charAt(1) === 'e' ? 1 : -1;
          w = Math.max(30, o.w + sx * dx); h = w / r;
          if (hh.charAt(1) === 'w') x = o.x + o.w - w;
          if (hh.charAt(0) === 'n') y = o.y + o.h - h;
        } else {
          if (hh.charAt(1) === 'e') w = Math.max(24, o.w + dx); else { w = Math.max(24, o.w - dx); x = o.x + o.w - w; }
          if (hh.charAt(0) === 's') h = Math.max(12, o.h + dy); else { h = Math.max(12, o.h - dy); y = o.y + o.h - h; }
        }
        e.x = Math.round(x); e.y = Math.round(y); e.w = Math.round(w); e.h = Math.round(h);
      }
      var dom = slideEl.querySelector('.sl-el[data-id="' + e.id + '"]');
      if (dom) { dom.style.left = e.x + 'px'; dom.style.top = e.y + 'px'; dom.style.width = e.w + 'px'; dom.style.height = e.h + 'px'; }
      updateSel();
    });
    function end() {
      if (!op) return;
      var o = op; op = null;
      if (o.moved) { commit(); return; }
      if (o.kind === 'move' && o.m.t === 'text') {
        var now = Date.now();
        if (lastTap.id === o.m.id && now - lastTap.t < 450) { lastTap.id = null; startEdit(o.m); }
        else lastTap = { id: o.m.id, t: now };
      }
    }
    slideEl.addEventListener('pointerup', end);
    slideEl.addEventListener('pointercancel', end);
  }
  function begin(kind, h, m, ev, was) {
    if (!m) return;
    op = { kind: kind, h: h, m: m, o: { x: m.x, y: m.y, w: m.w, h: m.h }, sx: ev.clientX, sy: ev.clientY, moved: false, was: was };
    try { slideEl.setPointerCapture(ev.pointerId); } catch (e) { }
    ev.preventDefault();
  }

  function startEdit(m) {
    var dom = slideEl.querySelector('.sl-el[data-id="' + m.id + '"]'); if (!dom) return;
    editing = m.id; updateSel();
    dom.contentEditable = 'true'; dom.focus();
    var r = document.createRange(); r.selectNodeContents(dom); r.collapse(false);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    dom.addEventListener('paste', function (ev) {
      ev.preventDefault();
      var t = (ev.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, t);
    });
    dom.addEventListener('blur', function f() { dom.removeEventListener('blur', f); if (editing === m.id) stopEdit(); });
  }
  function stopEdit() {
    if (!editing) return;
    var id = editing; editing = null;
    var dom = slideEl.querySelector('.sl-el[data-id="' + id + '"]');
    var s = slideNow(), m = null;
    for (var i = 0; i < s.els.length; i++) if (s.els[i].id === id) m = s.els[i];
    if (dom && m) {
      var t = dom.innerText.replace(/\n$/, '');
      dom.contentEditable = 'false';
      if (t !== m.text) { m.text = t; commit(); return; }
    }
    renderEditor();
  }

  // sisip dan ubah
  function insertText() {
    var th = themeOf(deck);
    var e = txt(300, 220, 360, 90, 'Ketuk dua kali untuk mengubah', 30, th.teks);
    slideNow().els.push(e); selId = e.id; commit();
  }
  function insertShape(kind) {
    var th = themeOf(deck);
    var dims = { rect: [260, 200, 240, 140], ellipse: [330, 190, 200, 200], triangle: [330, 190, 200, 180], arrow: [300, 220, 260, 120], star: [330, 180, 200, 200], line: [260, 260, 400, 6] };
    var d = dims[kind];
    var e = shp(kind, d[0], d[1], d[2], d[3], th.aksen);
    slideNow().els.push(e); selId = e.id; commit();
  }
  function shapeSheet() {
    openSheet('Pilih bentuk', [
      ['Persegi', function () { insertShape('rect'); }], ['Lingkaran', function () { insertShape('ellipse'); }],
      ['Segitiga', function () { insertShape('triangle'); }], ['Panah', function () { insertShape('arrow'); }],
      ['Bintang', function () { insertShape('star'); }], ['Garis', function () { insertShape('line'); }]]);
  }
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(new Blob([file.bytes], { type: file.mime || 'image/png' }));
      var im = new Image();
      im.onload = function () {
        var max = 1280, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        var png = /png|gif|webp|svg/.test(file.mime || '');
        var src = png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(url); res({ src: src, w: im.naturalWidth, h: im.naturalHeight });
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('gambar')); };
      im.src = url;
    });
  }
  function insertImage() {
    Native.openFile('image/*').then(function (f) {
      if (!f) return null; return loadImage(f);
    }).then(function (r) {
      if (!r) return;
      var k = Math.min(600 / r.w, 380 / r.h, 1.5), w = Math.round(r.w * k), h = Math.round(r.h * k);
      var e = { id: uid(), t: 'image', x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: w, h: h, src: r.src };
      slideNow().els.push(e); selId = e.id; commit();
    }).catch(function () { toast('Gambar tidak bisa dibuka'); });
  }
  function prop(fn) { var e = elNow(); if (!e) return; fn(e); commit(); }

  function applyLayout() {
    openSheet('Tata letak slide ini', null, function (box) {
      var note = document.createElement('p'); note.style.cssText = 'margin:0 0 10px;color:var(--redup);font-size:14px';
      note.textContent = 'Isi slide akan diganti. Kamu bisa mengurungkannya.'; box.appendChild(note);
      var g = document.createElement('div'); g.className = 'lay';
      LAYOUTS.forEach(function (l) {
        var b = document.createElement('button');
        var pv = document.createElement('div'); pv.className = 'pv';
        preview(pv, newSlide(l[0], themeOf(deck)), deck);
        b.appendChild(pv); b.appendChild(document.createTextNode(l[1]));
        b.onclick = function () { closeSheet(); slideNow().els = layoutEls(l[0], themeOf(deck)); selId = null; commit(); toast('Tata letak diganti', 'Urungkan', undo); };
        g.appendChild(b);
      });
      box.appendChild(g); fitPreviews();
    });
  }
  function newSlideSheet() {
    openSheet('Slide baru', null, function (box) {
      var g = document.createElement('div'); g.className = 'lay';
      LAYOUTS.forEach(function (l) {
        var b = document.createElement('button');
        var pv = document.createElement('div'); pv.className = 'pv';
        preview(pv, newSlide(l[0], themeOf(deck)), deck);
        b.appendChild(pv); b.appendChild(document.createTextNode(l[1]));
        b.onclick = function () { closeSheet(); addSlide(l[0]); };
        g.appendChild(b);
      });
      box.appendChild(g); fitPreviews();
    });
  }
  function notesSheet() {
    openSheet('Catatan pembicara', null, function (box) {
      var ta = document.createElement('textarea'); ta.value = slideNow().notes || ''; ta.placeholder = 'Tulis catatan untuk slide ini';
      box.appendChild(ta);
      var a = document.createElement('div'); a.className = 'acts';
      var ok = document.createElement('button'); ok.className = 'btn primary'; ok.textContent = 'Simpan';
      ok.onclick = function () { var v = ta.value; closeSheet(); if (v !== (slideNow().notes || '')) { slideNow().notes = v; commit(); } };
      a.appendChild(ok); box.appendChild(a);
    });
  }
  function editorMenu() {
    openSheet('Menu', [
      ['Gandakan slide', dupSlide],
      ['Hapus slide', delSlide, true],
      ['Ekspor ke berkas .pptx', exportPptx],
      ['Cetak atau simpan sebagai PDF', printDeck],
      ['Simpan cadangan (.json)', function () { backup([deck]); }]
    ]);
  }

  // ---------- ekspor dan impor ----------
  function backup(decks) {
    var data = JSON.stringify({ myslide: 1, decks: decks });
    var name = (decks.length === 1 ? decks[0].name : 'My Slide semua') + '.json';
    Native.saveFile(name.replace(/[^\w .\-]/g, ''), 'application/json', data).then(function (r) { if (r) toast('Cadangan tersimpan'); });
  }
  function importBackup(f) {
    if (!f) return 0;
    var j;
    try { j = JSON.parse(new TextDecoder().decode(f.bytes)); } catch (e) { toast('Berkas ini bukan cadangan My Slide'); return 0; }
    if (!j || !j.myslide || !Array.isArray(j.decks)) { toast('Berkas ini bukan cadangan My Slide'); return 0; }
    j.decks.forEach(function (d) {
      d.id = uid(); d.upd = Date.now(); d.slides = d.slides || [];
      d.slides.forEach(function (s) { s.id = uid(); (s.els || []).forEach(function (e) { e.id = uid(); }); });
      db.decks.push(d);
    });
    saveNow(); renderHome(); toast(j.decks.length + ' presentasi dibuka');
    return j.decks.length;
  }
  function hex(c) { return String(c || '#000000').replace('#', '').toUpperCase(); }
  function exportPptx() {
    if (typeof PptxGenJS === 'undefined') { toast('Pustaka ekspor tidak termuat'); return; }
    toast('Menyiapkan berkas');
    var p = new PptxGenJS(); p.layout = 'LAYOUT_16x9'; p.title = deck.name;
    var u = 10 / W, th = themeOf(deck);
    var ST = { rect: 'roundRect', ellipse: 'ellipse', triangle: 'triangle', arrow: 'rightArrow', star: 'star5', line: 'rect' };
    deck.slides.forEach(function (sl) {
      var s = p.addSlide(); s.background = { color: hex(sl.bg || th.bg) };
      sl.els.forEach(function (e) {
        var o = { x: e.x * u, y: e.y * u, w: e.w * u, h: e.h * u };
        if (e.t === 'text') {
          o.fontSize = Math.max(6, Math.round(e.size * 0.75)); o.bold = !!e.bold; o.italic = !!e.italic; o.color = hex(e.color);
          o.align = e.align; o.valign = 'top'; o.fontFace = 'Arial'; o.margin = 4;
          if (e.fill) o.fill = { color: hex(e.fill) };
          s.addText(e.text, o);
        } else if (e.t === 'shape') {
          o.fill = { color: hex(e.fill) }; o.line = { color: hex(e.fill), width: 0 };
          if (e.shape === 'rect' && e.h > 12) o.rectRadius = 0.1;
          s.addShape(ST[e.shape] || 'rect', o);
        } else if (e.t === 'image') {
          o.data = e.src.replace(/^data:/, ''); s.addImage(o);
        }
      });
      if (sl.notes) s.addNotes(sl.notes);
    });
    p.write({ outputType: 'arraybuffer' }).then(function (buf) {
      return Native.saveFile((deck.name.replace(/[^\w .\-]/g, '') || 'Presentasi') + '.pptx',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation', new Uint8Array(buf));
    }).then(function (r) { if (r) toast('Berkas .pptx tersimpan'); }).catch(function () { toast('Ekspor gagal'); });
  }
  function printDeck() {
    var pa = $('printArea'); pa.innerHTML = '';
    deck.slides.forEach(function (s) { var pg = document.createElement('div'); pg.className = 'pg'; fillSlide(pg, s, deck); pa.appendChild(pg); });
    setTimeout(function () { Native.print(deck.name); }, 80);
  }

  // ---------- presentasi layar penuh ----------
  var pi = 0, pOn = false;
  function startPresent() {
    stopEdit(); pOn = true; pi = cur;
    $('present').classList.remove('hidden'); Native.keepScreenOn(true);
    showP(true);
  }
  function endPresent() {
    pOn = false; $('present').classList.add('hidden'); Native.keepScreenOn(false);
    cur = pi; selId = null; renderEditor();
  }
  function fitP() {
    var w = window.innerWidth, h = window.innerHeight, k = Math.min(w / W, h / H), ps = $('pslide');
    ps.style.transform = 'scale(' + k + ')'; ps.style.left = ((w - W * k) / 2) + 'px'; ps.style.top = ((h - H * k) / 2) + 'px';
  }
  function showP(first) {
    var ps = $('pslide');
    function draw() { fillSlide(ps, deck.slides[pi], deck); fitP(); ps.style.opacity = 1; $('pinfo').textContent = (pi + 1) + ' dari ' + deck.slides.length; }
    if (first) { draw(); return; }
    ps.style.opacity = 0; setTimeout(draw, 120);
  }
  function stepP(d) { var n = pi + d; if (n < 0 || n >= deck.slides.length) return; pi = n; showP(); }
  function bindPresent() {
    var sx = 0, sy = 0, t0 = 0;
    $('present').addEventListener('pointerdown', function (ev) { if (ev.target.closest('#pExit')) return; sx = ev.clientX; sy = ev.clientY; t0 = Date.now(); });
    $('present').addEventListener('pointerup', function (ev) {
      if (ev.target.closest('#pExit') || !t0) return; t0 = 0;
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepP(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) stepP(ev.clientX < window.innerWidth * 0.3 ? -1 : 1);
    });
    $('pExit').onclick = endPresent;
  }

  // ---------- tombol kembali Android dan siklus hidup ----------
  window.onAndroidBack = function () {
    if (sheetOpen) { closeSheet(); return true; }
    if (pOn) { endPresent(); return true; }
    if (editing) { stopEdit(); return true; }
    if (deck && selId) { selId = null; updateSel(); return true; }
    if (deck) { closeDeck(); return true; }
    return false;
  };
  window.onAndroidPause = function () { if (editing) stopEdit(); saveNow(); };
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (editing) stopEdit(); saveNow(); } });

  // ---------- mulai ----------
  function init() {
    load(); bindStage(); bindPresent();
    $('btnImport').onclick = function () { Native.openFile('application/json,*/*').then(importBackup); };
    $('btnBack').onclick = closeDeck;
    $('btnUndo').onclick = undo; $('btnRedo').onclick = redo;
    $('btnPresent').onclick = startPresent; $('btnMenu').onclick = editorMenu;
    $('deckTitle').addEventListener('input', function () { deck.name = this.value || 'Tanpa judul'; deck.upd = Date.now(); save(); });
    $('btnAddSlide').onclick = newSlideSheet;
    document.querySelector('[data-ins=text]').onclick = insertText;
    document.querySelector('[data-ins=shape]').onclick = shapeSheet;
    document.querySelector('[data-ins=image]').onclick = insertImage;
    $('btnLayout').onclick = applyLayout; $('btnNotes').onclick = notesSheet;
    $('btnBg').onclick = function () { colorSheet('Warna latar slide', false, function (c) { slideNow().bg = c; commit(); }); };
    $('pSmall').onclick = function () { prop(function (e) { e.size = Math.max(8, e.size - 4); }); };
    $('pBig').onclick = function () { prop(function (e) { e.size = Math.min(200, e.size + 4); }); };
    $('pBold').onclick = function () { prop(function (e) { e.bold = !e.bold; }); };
    $('pItalic').onclick = function () { prop(function (e) { e.italic = !e.italic; }); };
    $('pAlign').onclick = function () { prop(function (e) { e.align = e.align === 'left' ? 'center' : e.align === 'center' ? 'right' : 'left'; }); };
    $('pColor').onclick = function () { colorSheet('Warna teks', false, function (c) { prop(function (e) { e.color = c; }); }); };
    $('pFill').onclick = function () { colorSheet('Warna isi', true, function (c) { prop(function (e) { e.fill = c; }); }); };
    $('pDup').onclick = function () { var e = elNow(); if (!e) return; var c = clone(e); c.id = uid(); c.x += 24; c.y += 24; slideNow().els.push(c); selId = c.id; commit(); };
    $('pFront').onclick = function () { var e = elNow(); if (!e) return; var a = slideNow().els; a.splice(a.indexOf(e), 1); a.push(e); commit(); };
    $('pDel').onclick = function () { var e = elNow(); if (!e) return; var a = slideNow().els; a.splice(a.indexOf(e), 1); selId = null; commit(); toast('Objek dihapus', 'Urungkan', undo); };
    $('pDone').onclick = function () { selId = null; updateSel(); };
    document.addEventListener('keydown', function (ev) {
      if (pOn) {
        if (ev.key === 'ArrowRight' || ev.key === ' ' || ev.key === 'PageDown') stepP(1);
        else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') stepP(-1);
        else if (ev.key === 'Escape') endPresent();
        return;
      }
      if (!deck || editing || ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA') return;
      if ((ev.key === 'Delete' || ev.key === 'Backspace') && elNow()) $('pDel').onclick();
      else if ((ev.ctrlKey || ev.metaKey) && ev.key === 'z') undo();
      else if ((ev.ctrlKey || ev.metaKey) && ev.key === 'y') redo();
    });
    window.addEventListener('resize', function () { fitStage(); fitP(); fitPreviews(); if (deck) renderEditor(); });
    if (window.ResizeObserver) new ResizeObserver(function () { fitStage(); }).observe($('stagewrap'));
    renderHome();
    var inc = Native.takeIncoming();
    if (inc) importBackup(inc);
    window.__myslide = { get deck() { return deck; }, exportPptx: exportPptx };
  }
  init();
})();
