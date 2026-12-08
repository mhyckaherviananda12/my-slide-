// Slide transitions and object animations, stored as real PowerPoint XML.
(function (g) {
  'use strict';
  var C = g.OXC, E = g.OXE, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, pth = C.pth;
  var NS = { p14: 'http://schemas.microsoft.com/office/powerpoint/2010/main', p15: 'http://schemas.microsoft.com/office/powerpoint/2012/main', p159: 'http://schemas.microsoft.com/office/powerpoint/2015/09/main', mc: 'http://schemas.openxmlformats.org/markup-compatibility/2006' };

  // ---------- transition catalog ----------
  var D4 = [['From Bottom', { dir: 'u' }], ['From Left', { dir: 'r' }], ['From Right', { dir: 'l' }], ['From Top', { dir: 'd' }]];
  var D8 = D4.concat([['From Top-Left', { dir: 'rd' }], ['From Top-Right', { dir: 'ld' }], ['From Bottom-Left', { dir: 'ru' }], ['From Bottom-Right', { dir: 'lu' }]]);
  var LR = [['From Right', { dir: 'l' }], ['From Left', { dir: 'r' }]];
  var UD4 = [['From Right', { dir: 'l' }], ['From Left', { dir: 'r' }], ['From Bottom', { dir: 'u' }], ['From Top', { dir: 'd' }]];
  var HV = [['Vertical', { dir: 'vert' }], ['Horizontal', { dir: 'horz' }]];
  function P15(id, label, prst, opts, ico) { return { id: id, label: label, grp: 'Exciting', ns: 'p15', tag: 'prstTrans', base: { prst: prst }, opts: opts || [['Right', {}], ['Left', { invX: '1' }]], ico: ico }; }
  var T = [
    { id: 'none', label: 'None', grp: 'Subtle', ico: '⌀' },
    { id: 'morph', label: 'Morph', grp: 'Subtle', ns: 'p159', tag: 'morph', base: {}, opts: [['Objects', { option: 'byObject' }], ['Words', { option: 'byWord' }], ['Characters', { option: 'byChar' }]] },
    { id: 'fade', label: 'Fade', grp: 'Subtle', ns: 'p', tag: 'fade', base: {}, opts: [['Smoothly', {}], ['Through Black', { thruBlk: '1' }]] },
    { id: 'push', label: 'Push', grp: 'Subtle', ns: 'p', tag: 'push', base: {}, opts: D4 },
    { id: 'wipe', label: 'Wipe', grp: 'Subtle', ns: 'p', tag: 'wipe', base: {}, opts: D4 },
    { id: 'split', label: 'Split', grp: 'Subtle', ns: 'p', tag: 'split', base: {}, opts: [['Vertical In', { orient: 'vert', dir: 'in' }], ['Vertical Out', { orient: 'vert', dir: 'out' }], ['Horizontal In', { orient: 'horz', dir: 'in' }], ['Horizontal Out', { orient: 'horz', dir: 'out' }]] },
    { id: 'reveal', label: 'Reveal', grp: 'Subtle', ns: 'p14', tag: 'reveal', base: {}, opts: [['Smoothly From Left', { dir: 'l' }], ['Smoothly From Right', { dir: 'r' }], ['Through Black From Left', { dir: 'l', thruBlk: '1' }], ['Through Black From Right', { dir: 'r', thruBlk: '1' }]] },
    { id: 'randomBar', label: 'Random Bars', grp: 'Subtle', ns: 'p', tag: 'randomBar', base: {}, opts: [['Vertical', { dir: 'vert' }], ['Horizontal', { dir: 'horz' }]] },
    { id: 'shape', label: 'Shape', grp: 'Subtle', ns: 'p', tag: 'circle', base: {}, opts: [['Circle', { tag: 'circle' }], ['Diamond', { tag: 'diamond' }], ['Plus', { tag: 'plus' }]] },
    { id: 'uncover', label: 'Uncover', grp: 'Subtle', ns: 'p', tag: 'pull', base: {}, opts: D8 },
    { id: 'cover', label: 'Cover', grp: 'Subtle', ns: 'p', tag: 'cover', base: {}, opts: D8 },
    { id: 'flash', label: 'Flash', grp: 'Subtle', ns: 'p14', tag: 'flash', base: {}, opts: [['Default', {}]] },
    P15('fallOver', 'Fall Over', 'fallOver'), P15('drape', 'Drape', 'drape'), P15('curtains', 'Curtains', 'curtains', [['Default', {}]]), P15('wind', 'Wind', 'wind'),
    P15('prestige', 'Prestige', 'prestige', [['Default', {}]]), P15('fracture', 'Fracture', 'fracture', [['Default', {}]]), P15('crush', 'Crush', 'crush', [['Default', {}]]),
    P15('peelOff', 'Peel Off', 'peelOff'), { id: 'pageCurl', label: 'Page Curl', grp: 'Exciting', ns: 'p15', tag: 'prstTrans', base: { prst: 'pageCurlDouble' }, opts: [['Double Right', { prst: 'pageCurlDouble' }], ['Double Left', { prst: 'pageCurlDouble', invX: '1' }], ['Single Right', { prst: 'pageCurlSingle' }], ['Single Left', { prst: 'pageCurlSingle', invX: '1' }]] },
    P15('airplane', 'Airplane', 'airplane'), P15('origami', 'Origami', 'origami'),
    { id: 'dissolve', label: 'Dissolve', grp: 'Exciting', ns: 'p', tag: 'dissolve', base: {}, opts: [['Default', {}]] },
    { id: 'checker', label: 'Checkerboard', grp: 'Exciting', ns: 'p', tag: 'checker', base: {}, opts: [['Across', { dir: 'horz' }], ['Down', { dir: 'vert' }]] },
    { id: 'blinds', label: 'Blinds', grp: 'Exciting', ns: 'p', tag: 'blinds', base: {}, opts: HV },
    { id: 'wheel', label: 'Clock', grp: 'Exciting', ns: 'p', tag: 'wheel', base: {}, opts: [['Clockwise', { spokes: '1' }], ['2 Spokes', { spokes: '2' }], ['3 Spokes', { spokes: '3' }], ['4 Spokes', { spokes: '4' }], ['8 Spokes', { spokes: '8' }]] },
    { id: 'ripple', label: 'Ripple', grp: 'Exciting', ns: 'p14', tag: 'ripple', base: {}, opts: [['From Center', {}], ['From Top-Left', { dir: 'lu' }], ['From Top-Right', { dir: 'ru' }], ['From Bottom-Left', { dir: 'ld' }], ['From Bottom-Right', { dir: 'rd' }]] },
    { id: 'honeycomb', label: 'Honeycomb', grp: 'Exciting', ns: 'p14', tag: 'honeycomb', base: {}, opts: [['Default', {}]] },
    { id: 'glitter', label: 'Glitter', grp: 'Exciting', ns: 'p14', tag: 'glitter', base: {}, opts: [['Diamonds from Left', { pattern: 'diamond', dir: 'l' }], ['Diamonds from Right', { pattern: 'diamond', dir: 'r' }], ['Hexagons from Left', { pattern: 'hexagon', dir: 'l' }], ['Hexagons from Right', { pattern: 'hexagon', dir: 'r' }]] },
    { id: 'vortex', label: 'Vortex', grp: 'Exciting', ns: 'p14', tag: 'vortex', base: {}, opts: UD4 },
    { id: 'shred', label: 'Shred', grp: 'Exciting', ns: 'p14', tag: 'shred', base: {}, opts: [['Strips In', { pattern: 'strip', dir: 'in' }], ['Strips Out', { pattern: 'strip', dir: 'out' }], ['Particles In', { pattern: 'particle', dir: 'in' }], ['Particles Out', { pattern: 'particle', dir: 'out' }]] },
    { id: 'switch', label: 'Switch', grp: 'Exciting', ns: 'p14', tag: 'switch', base: {}, opts: LR },
    { id: 'flip', label: 'Flip', grp: 'Exciting', ns: 'p14', tag: 'flip', base: {}, opts: LR },
    { id: 'gallery', label: 'Gallery', grp: 'Exciting', ns: 'p14', tag: 'gallery', base: {}, opts: LR },
    { id: 'cube', label: 'Cube', grp: 'Exciting', ns: 'p14', tag: 'prism', base: {}, opts: UD4 },
    { id: 'doors', label: 'Doors', grp: 'Exciting', ns: 'p14', tag: 'doors', base: {}, opts: HV },
    { id: 'box', label: 'Box', grp: 'Exciting', ns: 'p14', tag: 'prism', base: { isInverted: '1' }, opts: UD4 },
    { id: 'zoom', label: 'Zoom', grp: 'Exciting', ns: 'p', tag: 'zoom', base: {}, opts: [['In', { dir: 'in' }], ['Out', { dir: 'out' }]] },
    { id: 'random', label: 'Random', grp: 'Exciting', ns: 'p', tag: 'random', base: {}, opts: [['Default', {}]] },
    { id: 'pan', label: 'Pan', grp: 'Dynamic Content', ns: 'p14', tag: 'pan', base: {}, opts: UD4 },
    { id: 'ferris', label: 'Ferris Wheel', grp: 'Dynamic Content', ns: 'p14', tag: 'ferris', base: {}, opts: LR },
    { id: 'conveyor', label: 'Conveyor', grp: 'Dynamic Content', ns: 'p14', tag: 'conveyor', base: {}, opts: LR },
    { id: 'rotate', label: 'Rotate', grp: 'Dynamic Content', ns: 'p14', tag: 'prism', base: { isContent: '1' }, opts: UD4 },
    { id: 'window', label: 'Window', grp: 'Dynamic Content', ns: 'p14', tag: 'window', base: {}, opts: HV },
    { id: 'orbit', label: 'Orbit', grp: 'Dynamic Content', ns: 'p14', tag: 'prism', base: { isContent: '1', isInverted: '1' }, opts: UD4 },
    { id: 'flythrough', label: 'Fly Through', grp: 'Dynamic Content', ns: 'p14', tag: 'flythrough', base: {}, opts: [['In', {}], ['Out', { dir: 'out' }], ['In and Bounce', { hasBounce: '1' }], ['Out and Bounce', { dir: 'out', hasBounce: '1' }]] }
  ];
  var BYID = {}; T.forEach(function (t) { BYID[t.id] = t; });

  function elAttrs(el) { var o = {}; for (var i = 0; i < el.attributes.length; i++) { var a = el.attributes[i]; if (!/^xmlns/.test(a.name)) o[a.localName] = a.value; } return o; }
  function matchEntry(tag, a) {
    var best = null, bs = -1;
    T.forEach(function (t) {
      if (!t.tag) return; var tagOk = t.id === 'shape' ? /^(circle|diamond|plus)$/.test(tag) : (tag === t.tag || (t.id === 'pageCurl' && tag === 'prstTrans' && /^pageCurl/.test(a.prst || '')));
      if (!tagOk) return; var ok = true, sc = 0; Object.keys(t.base).forEach(function (k) { if (t.id === 'pageCurl') return; if (a[k] !== t.base[k]) ok = false; else sc++; });
      if (t.id !== 'pageCurl' && t.base.isInverted === undefined && t.id !== 'orbit' && a.isInverted === '1' && t.tag === 'prism') ok = false;
      if (t.base.isContent === undefined && a.isContent === '1' && t.tag === 'prism') ok = false;
      if (ok && sc > bs) { best = t; bs = sc; }
    });
    return best;
  }
  function pickOpt(t, tag, a) {
    var bi = 0, bs = -1;
    t.opts.forEach(function (o, i) {
      var sc = 0, ok = true, oa = o[1]; Object.keys(oa).forEach(function (k) { var v = k === 'tag' ? tag : a[k]; if (v === oa[k]) sc++; else ok = false; });
      if (ok) { var extra = Object.keys(a).filter(function (k) { return a[k] !== undefined && !(k in oa) && !(k in t.base) && k !== 'invY' && k !== 'prst'; }).length; sc = sc * 10 - extra; if (sc > bs) { bs = sc; bi = i; } }
    });
    return bi;
  }

  function findTr(root) {
    var ac = kid(root, 'AlternateContent'), tr = kid(root, 'transition');
    if (ac && /transition/.test(C.ser(ac))) { var cho = kid(ac, 'Choice'), fb = kid(ac, 'Fallback'); tr = pth(cho, 'transition'); return { tr: tr, fb: pth(fb, 'transition'), ac: ac }; }
    return { tr: tr, fb: null, ac: null };
  }
  function getTransition(pkg, slidePath) {
    var d = pkg.xml(slidePath), root = d.documentElement, f = findTr(root), tr = f.tr, def = { type: 'none', opt: 0, dur: 0.7, adv: false, advTm: 5, click: true };
    if (!tr) return def;
    var ch = kids(tr)[0], dur = tr.getAttributeNS(NS.p14, 'dur'); dur = dur ? +dur / 1000 : ({ slow: 1, med: 0.75, fast: 0.5 })[at(tr, 'spd', 'fast')] || 0.5;
    var o = { type: 'none', opt: 0, dur: dur, adv: tr.hasAttribute('advTm'), advTm: atn(tr, 'advTm', 5000) / 1000, click: at(tr, 'advClick', '1') !== '0' };
    if (ch) {
      var a = elAttrs(ch), ent = matchEntry(ch.localName, a);
      if (ent) { o.type = ent.id; o.opt = pickOpt(ent, ch.localName, a); } else { o.type = 'other'; o.raw = ch.localName; o.rawAttrs = a; o.rawXml = C.ser(f.ac || tr); }
    }
    return o;
  }
  // Effective visual spec for the slide show: {id, a}
  function transSpec(t) {
    if (!t || t.type === 'none') return { id: 'none', a: {} };
    var ent = BYID[t.type]; if (!ent) return { id: 'fade', a: {} };
    var oa = (ent.opts[t.opt] || ent.opts[0] || ['', {}])[1], a = {}; Object.keys(ent.base || {}).forEach(function (k) { a[k] = ent.base[k]; }); Object.keys(oa).forEach(function (k) { a[k] = oa[k]; });
    if (ent.id === 'pageCurl' || ent.id === 'fallOver' || /^(drape|curtains|wind|prestige|fracture|crush|peelOff|airplane|origami)$/.test(ent.id)) a.invX = a.invX || '0';
    return { id: ent.id, a: a };
  }
  function setTransition(pkg, slidePath, o) {
    var d = pkg.xml(slidePath), root = d.documentElement;
    kids(root).forEach(function (c) { if (c.localName === 'transition' || (c.localName === 'AlternateContent' && /transition/.test(C.ser(c)) && !/timing/.test(c.localName))) root.removeChild(c); });
    var spd = o.dur >= 1 ? 'slow' : o.dur >= 0.75 ? 'med' : 'fast', timing = (o.click === false ? ' advClick="0"' : '') + (o.adv ? ' advTm="' + Math.round(o.advTm * 1000) + '"' : ''), at2 = ' spd="' + spd + '"' + timing, dms = Math.round(o.dur * 1000), xml = null;
    if (o.type === 'other' && o.rawXml) {
      var tmp = C.fromXml(d, o.rawXml.replace(/<p:transition [^>]*?(\/?)>/g, function (m, sl) { return '<p:transition' + at2 + ' p14:dur="' + dms + '"' + sl + '>'; }));
      root.insertBefore(tmp, kid(root, 'timing') || kid(root, 'extLst')); pkg.touch(d); return;
    }
    if (o.type !== 'none' || o.adv || o.click === false) {
      var ent = BYID[o.type], inner = '', fbInner = '', need = 'p14', decl = ' xmlns:p14="' + NS.p14 + '"';
      if (ent && ent.tag) {
        var a = Object.assign({}, ent.base, (ent.opts[o.opt || 0] || ent.opts[0])[1]), tag = a.tag || ent.tag; delete a.tag;
        var attrs = Object.keys(a).map(function (k) { return ' ' + k + '="' + a[k] + '"'; }).join(''), ns = ent.ns === 'p' ? 'p' : ent.ns === 'p14' ? 'p14' : ent.ns === 'p15' ? 'p15' : 'p159';
        inner = '<' + ns + ':' + tag + attrs + '/>';
        if (ns === 'p15') { need = 'p15'; decl = ' xmlns:p14="' + NS.p14 + '" xmlns:p15="' + NS.p15 + '"'; }
        if (ns === 'p159') { need = 'p159'; decl = ' xmlns:p14="' + NS.p14 + '" xmlns:p159="' + NS.p159 + '"'; }
        fbInner = ns === 'p' ? inner : '<p:fade/>';
      }
      xml = '<mc:AlternateContent xmlns:mc="' + NS.mc + '"><mc:Choice' + decl + ' Requires="' + need + '"><p:transition' + at2 + ' p14:dur="' + dms + '">' + inner + '</p:transition></mc:Choice><mc:Fallback><p:transition' + at2 + '>' + fbInner + '</p:transition></mc:Fallback></mc:AlternateContent>';
    }
    if (xml) root.insertBefore(C.fromXml(d, xml), kid(root, 'timing') || kid(root, 'extLst'));
    pkg.touch(d);
  }

  // ---------- animation catalog ----------
  // cls: entr | emph | exit, pid: PowerPoint presetID
  var A = [
    { k: 'appear', label: 'Appear', cls: 'entr', pid: 1, subs: null },
    { k: 'fade', label: 'Fade', cls: 'entr', pid: 10, subs: null },
    { k: 'flyIn', label: 'Fly In', cls: 'entr', pid: 2, subs: [['From Bottom', 4], ['From Left', 8], ['From Right', 2], ['From Top', 1]] },
    { k: 'floatIn', label: 'Float In', cls: 'entr', pid: 42, subs: [['Float Up', 0], ['Float Down', 1]] },
    { k: 'wipeIn', label: 'Wipe', cls: 'entr', pid: 22, subs: [['From Bottom', 4], ['From Left', 8], ['From Right', 2], ['From Top', 1]] },
    { k: 'splitIn', label: 'Split', cls: 'entr', pid: 16, subs: [['Vertical In', 21], ['Vertical Out', 37], ['Horizontal In', 26], ['Horizontal Out', 42]] },
    { k: 'wheelIn', label: 'Wheel', cls: 'entr', pid: 21, subs: [['1 Spoke', 1], ['2 Spokes', 2], ['3 Spokes', 3], ['4 Spokes', 4], ['8 Spokes', 8]] },
    { k: 'barsIn', label: 'Random Bars', cls: 'entr', pid: 14, subs: [['Vertical', 5], ['Horizontal', 10]] },
    { k: 'zoomIn', label: 'Zoom', cls: 'entr', pid: 53, subs: null },
    { k: 'pulse', label: 'Pulse', cls: 'emph', pid: 26, subs: null },
    { k: 'grow', label: 'Grow/Shrink', cls: 'emph', pid: 6, subs: [['Larger', 0], ['Smaller', 1]] },
    { k: 'spin', label: 'Spin', cls: 'emph', pid: 8, subs: [['Clockwise', 0], ['Counterclockwise', 1]] },
    { k: 'teeter', label: 'Teeter', cls: 'emph', pid: 32, subs: null },
    { k: 'disappear', label: 'Disappear', cls: 'exit', pid: 1, subs: null },
    { k: 'fadeOut', label: 'Fade', cls: 'exit', pid: 10, subs: null },
    { k: 'flyOut', label: 'Fly Out', cls: 'exit', pid: 2, subs: [['To Bottom', 4], ['To Left', 8], ['To Right', 2], ['To Top', 1]] },
    { k: 'floatOut', label: 'Float Out', cls: 'exit', pid: 42, subs: [['Sink Down', 0], ['Float Up', 1]] },
    { k: 'wipeOut', label: 'Wipe', cls: 'exit', pid: 22, subs: [['To Bottom', 4], ['To Left', 8], ['To Right', 2], ['To Top', 1]] },
    { k: 'splitOut', label: 'Split', cls: 'exit', pid: 16, subs: [['Vertical In', 21], ['Vertical Out', 37], ['Horizontal In', 26], ['Horizontal Out', 42]] },
    { k: 'wheelOut', label: 'Wheel', cls: 'exit', pid: 21, subs: [['1 Spoke', 1], ['2 Spokes', 2], ['3 Spokes', 3], ['4 Spokes', 4], ['8 Spokes', 8]] },
    { k: 'barsOut', label: 'Random Bars', cls: 'exit', pid: 14, subs: [['Vertical', 5], ['Horizontal', 10]] },
    { k: 'zoomOut', label: 'Zoom', cls: 'exit', pid: 53, subs: null }
  ];
  var ABY = {}; A.forEach(function (a) { ABY[a.k] = a; });
  ABY.media = { k: 'media', label: 'Play', cls: 'media', pid: 1, subs: null };
  function animKey(cls, pid) { var f = A.filter(function (a) { return a.cls === cls && a.pid === pid; })[0]; return f ? f.k : null; }

  function getAnims(pkg, slidePath) {
    var d = pkg.xml(slidePath), root = d.documentElement, tm = kid(root, 'timing'), out = [], other = 0;
    if (!tm) return { list: out, other: 0 };
    var all = tm.getElementsByTagNameNS(C.NSMAP.p, 'cTn');
    var main = null; Array.prototype.forEach.call(all, function (c) { if (c.getAttribute('nodeType') === 'mainSeq') main = c; });
    if (!main) return { list: out, other: 0 };
    Array.prototype.forEach.call(main.getElementsByTagNameNS(C.NSMAP.p, 'cTn'), function (c) {
      var cls = c.getAttribute('presetClass');
      if (cls === 'mediacall') {
        var mt = c.getElementsByTagNameNS(C.NSMAP.p, 'spTgt')[0], mn = at(c, 'nodeType', 'clickEffect'), mc = pth(c, 'stCondLst/cond');
        if (mt) out.push({ spid: at(mt, 'spid', ''), k: 'media', sub: 0, node: mn === 'withEffect' ? 'with' : mn === 'afterEffect' ? 'after' : 'click', dur: 1, delay: mc ? atn(mc, 'delay', 0) : 0, mo: { loop: false, hide: false, vol: 80, rewind: false } });
        return;
      }
      if (!cls || !/^(entr|emph|exit)$/.test(cls)) { if (c.getAttribute('presetClass')) other++; return; }
      var k = animKey(cls, atn(c, 'presetID', 0)), tg = c.getElementsByTagNameNS(C.NSMAP.p, 'spTgt')[0]; if (!tg) return;
      var dur = 500, ds = c.getElementsByTagNameNS(C.NSMAP.p, 'cTn'); Array.prototype.forEach.call(ds, function (x) { var v = atn(x, 'dur', 0); if (v > 1 && v < 60000 && dur === 500) dur = v; });
      var own = pth(c, 'stCondLst/cond'), delay = own ? atn(own, 'delay', 0) : 0; if (!k) { other++; k = '?'; }
      var node = at(c, 'nodeType', 'clickEffect'); out.push({ spid: at(tg, 'spid', ''), k: k, sub: atn(c, 'presetSubtype', 0), node: node === 'withEffect' ? 'with' : node === 'afterEffect' ? 'after' : 'click', dur: dur, delay: delay });
    });
    // pengaturan media (loop, sembunyi, volume) ada pada simpul p:video dan p:audio
    ['video', 'audio'].forEach(function (tn) {
      Array.prototype.forEach.call(tm.getElementsByTagNameNS(C.NSMAP.p, tn), function (mv) {
        var cm = kid(mv, 'cMediaNode'), tg = cm && cm.getElementsByTagNameNS(C.NSMAP.p, 'spTgt')[0], ct = cm && kid(cm, 'cTn'); if (!tg) return;
        out.forEach(function (e) { if (e.k === 'media' && e.spid === at(tg, 'spid', '')) { e.mo.vol = Math.round(atn(cm, 'vol', 80000) / 1000); e.mo.hide = at(cm, 'showWhenStopped', '1') === '0'; e.mo.loop = !!ct && at(ct, 'repeatCount', '') === 'indefinite'; e.mo.rewind = !!ct && at(ct, 'fill', 'hold') === 'remove'; } });
      });
    });
    return { list: out, other: other };
  }

  var idc = 0;
  function nid() { return ++idc; }
  function setV(spid, v, delay) { return '<p:set><p:cBhvr><p:cTn id="' + nid() + '" dur="1" fill="hold"><p:stCondLst><p:cond delay="' + delay + '"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="' + spid + '"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="' + v + '"/></p:to></p:set>'; }
  function aeff(spid, filter, tr, dur) { return '<p:animEffect transition="' + tr + '" filter="' + filter + '"><p:cBhvr><p:cTn id="' + nid() + '" dur="' + dur + '"/><p:tgtEl><p:spTgt spid="' + spid + '"/></p:tgtEl></p:cBhvr></p:animEffect>'; }
  function anim(spid, attr, from, to, dur, extra) { return '<p:anim calcmode="lin" valueType="num"' + (extra || '') + '><p:cBhvr><p:cTn id="' + nid() + '" dur="' + dur + '" fill="hold"/><p:tgtEl><p:spTgt spid="' + spid + '"/></p:tgtEl><p:attrNameLst><p:attrName>' + attr + '</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="' + from + '"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="' + to + '"/></p:val></p:tav></p:tavLst></p:anim>'; }
  function body(e, a) {
    var s = e.spid, d = e.dur, x = a.cls === 'exit', tr = x ? 'out' : 'in', vis = function (t) { return setV(s, x ? 'hidden' : 'visible', x ? Math.max(0, d - 1) : 0); };
    var dirs = { 1: 'up', 2: 'right', 4: 'down', 8: 'left' };
    switch (a.k) {
      case 'appear': case 'disappear': return setV(s, x ? 'hidden' : 'visible', 0);
      case 'fade': case 'fadeOut': return vis() + aeff(s, 'fade', tr, d);
      case 'flyIn': case 'flyOut': { var sb = e.sub, ax = (sb === 2 || sb === 8) ? 'ppt_x' : 'ppt_y', val = sb === 8 ? '0-#ppt_w/2' : sb === 2 ? '1+#ppt_w/2' : sb === 1 ? '0-#ppt_h/2' : '1+#ppt_h/2';
        return vis() + (x ? anim(s, ax, '#' + ax, val, d) : anim(s, ax, val, '#' + ax, d)); }
      case 'floatIn': case 'floatOut': return vis() + (x ? anim(s, 'ppt_y', '#ppt_y', e.sub ? '#ppt_y-.1' : '#ppt_y+.1', d) : anim(s, 'ppt_y', e.sub ? '#ppt_y+.1' : '#ppt_y-.1', '#ppt_y', d)) + aeff(s, 'fade', tr, d);
      case 'wipeIn': case 'wipeOut': return vis() + aeff(s, 'wipe(' + (dirs[e.sub] || 'left') + ')', tr, d);
      case 'splitIn': case 'splitOut': return vis() + aeff(s, 'barn(' + ({ 21: 'inVertical', 37: 'outVertical', 26: 'inHorizontal', 42: 'outHorizontal' }[e.sub] || 'inVertical') + ')', tr, d);
      case 'wheelIn': case 'wheelOut': return vis() + aeff(s, 'wheel(' + (e.sub || 1) + ')', tr, d);
      case 'barsIn': case 'barsOut': return vis() + aeff(s, 'randombar(' + (e.sub === 5 ? 'vertical' : 'horizontal') + ')', tr, d);
      case 'zoomIn': case 'zoomOut': return vis() + (x ? anim(s, 'ppt_w', '#ppt_w', '0', d) + anim(s, 'ppt_h', '#ppt_h', '0', d) : anim(s, 'ppt_w', '0', '#ppt_w', d) + anim(s, 'ppt_h', '0', '#ppt_h', d)) + aeff(s, 'fade', tr, d);
      case 'pulse': return '<p:animScale><p:cBhvr><p:cTn id="' + nid() + '" dur="' + d + '" autoRev="1" fill="hold"/><p:tgtEl><p:spTgt spid="' + s + '"/></p:tgtEl></p:cBhvr><p:by x="105000" y="105000"/></p:animScale>';
      case 'grow': return '<p:animScale><p:cBhvr><p:cTn id="' + nid() + '" dur="' + d + '" fill="hold"/><p:tgtEl><p:spTgt spid="' + s + '"/></p:tgtEl></p:cBhvr><p:by x="' + (e.sub ? 50000 : 150000) + '" y="' + (e.sub ? 50000 : 150000) + '"/></p:animScale>';
      case 'spin': return '<p:animRot by="' + (e.sub ? -21600000 : 21600000) + '"><p:cBhvr><p:cTn id="' + nid() + '" dur="' + d + '" fill="hold"/><p:tgtEl><p:spTgt spid="' + s + '"/></p:tgtEl><p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst></p:cBhvr></p:animRot>';
      case 'teeter': return '<p:animRot by="300000"><p:cBhvr><p:cTn id="' + nid() + '" dur="' + Math.round(d / 4) + '" autoRev="1" repeatCount="2" fill="hold"/><p:tgtEl><p:spTgt spid="' + s + '"/></p:tgtEl><p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst></p:cBhvr></p:animRot>';
    }
    return setV(s, 'visible', 0);
  }
  function setAnims(pkg, slidePath, list) {
    var d = pkg.xml(slidePath), root = d.documentElement; idc = 2;
    kids(root).forEach(function (c) { if (c.localName === 'timing') root.removeChild(c); });
    if (list.length) {
      var groups = [], cur = null;
      list.forEach(function (e, i) { if (e.node === 'click' || !cur) { cur = { inner: [], t: 0 }; groups.push(cur); } var inner = cur.inner[cur.inner.length - 1]; if (e.node === 'after' || !inner) { inner = { delay: cur.t, effs: [], end: cur.t }; cur.inner.push(inner); } inner.effs.push(e); inner.end = Math.max(inner.end, inner.delay + (e.delay || 0) + e.dur); cur.t = inner.end; });
      var sx = '';
      groups.forEach(function (gr) {
        var gid = nid(), ginner = '';
        gr.inner.forEach(function (inn) {
          var iid = nid(), effs = '';
          inn.effs.forEach(function (e, j) {
            if (e.k === 'media') {
              var mid = nid(), nt0 = e.node === 'click' && inn === gr.inner[0] && j === 0 ? 'clickEffect' : e.node === 'after' && j === 0 ? 'afterEffect' : 'withEffect';
              effs += '<p:par><p:cTn id="' + mid + '" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="' + nt0 + '"><p:stCondLst><p:cond delay="' + (e.delay || 0) + '"/></p:stCondLst><p:childTnLst><p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="' + nid() + '" dur="1" fill="hold"/><p:tgtEl><p:spTgt spid="' + e.spid + '"/></p:tgtEl></p:cBhvr></p:cmd></p:childTnLst></p:cTn></p:par>'; return;
            }
            var a = ABY[e.k] || ABY.appear, eid = nid(), nt = e.node === 'click' && inn === gr.inner[0] && j === 0 ? 'clickEffect' : e.node === 'after' && j === 0 ? 'afterEffect' : 'withEffect';
            effs += '<p:par><p:cTn id="' + eid + '" presetID="' + a.pid + '" presetClass="' + a.cls + '" presetSubtype="' + (e.sub || 0) + '" fill="hold" grpId="0" nodeType="' + nt + '"><p:stCondLst><p:cond delay="' + (e.delay || 0) + '"/></p:stCondLst><p:childTnLst>' + body(e, a) + '</p:childTnLst></p:cTn></p:par>';
          });
          ginner += '<p:par><p:cTn id="' + iid + '" fill="hold"><p:stCondLst><p:cond delay="' + inn.delay + '"/></p:stCondLst><p:childTnLst>' + effs + '</p:childTnLst></p:cTn></p:par>';
        });
        var auto = groups.indexOf(gr) === 0 && list[0].node !== 'click';
        sx += '<p:par><p:cTn id="' + gid + '" fill="hold"><p:stCondLst><p:cond delay="indefinite"/>' + (auto ? '<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>' : '') + '</p:stCondLst><p:childTnLst>' + ginner + '</p:childTnLst></p:cTn></p:par>';
      });
      var seen = {}, bld = '', mnodes = '';
      list.forEach(function (e) {
        if (e.k !== 'media' || seen['m' + e.spid]) return; seen['m' + e.spid] = 1;
        var mo = e.mo || {}, isVid = false, ns = root.getElementsByTagNameNS('*', 'cNvPr');
        Array.prototype.forEach.call(ns, function (x) { if (x.getAttribute('id') === e.spid && x.parentNode && x.parentNode.parentNode && x.parentNode.parentNode.getElementsByTagNameNS('*', 'videoFile').length) isVid = true; });
        var tag = isVid ? 'video' : 'audio', cn = '<p:cMediaNode vol="' + Math.round((mo.vol == null ? 80 : mo.vol) * 1000) + '"' + (mo.hide ? ' showWhenStopped="0"' : '') + '><p:cTn id="' + nid() + '" fill="' + (mo.rewind ? 'remove' : 'hold') + '" display="0"' + (mo.loop ? ' repeatCount="indefinite"' : '') + '><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>' + (isVid ? '' : '<p:endCondLst><p:cond evt="onStopAudio" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:endCondLst>') + '</p:cTn><p:tgtEl><p:spTgt spid="' + e.spid + '"/></p:tgtEl></p:cMediaNode>';
        mnodes += '<p:' + tag + (isVid ? ' fullScrn="0"' : '') + '>' + cn + '</p:' + tag + '>';
      });
      list.forEach(function (e) { if (e.k !== 'media' && !seen[e.spid]) { seen[e.spid] = 1; bld += '<p:bldP spid="' + e.spid + '" grpId="0" animBg="1"/>'; } });
      var xml = '<p:timing xmlns:p="' + C.NSMAP.p + '"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>' + sx + '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>' + mnodes + '</p:childTnLst></p:cTn></p:par></p:tnLst>' + (bld ? '<p:bldLst>' + bld + '</p:bldLst>' : '') + '</p:timing>';
      var el = C.fromXml(d, xml), ext = kid(root, 'extLst'); root.insertBefore(el, ext);
    }
    pkg.touch(d);
  }
  // Fix ids for fresh trees: PowerPoint wants unique ids, ours are generated in order but the root ids 1 and 2 are fixed.
  g.OXFX = { T: T, BYID: BYID, A: A, ABY: ABY, transSpec: transSpec, getAnims: getAnims };
  E.getTransition = getTransition; E.setTransition = setTransition; E.getAnims = getAnims; E.setAnims = setAnims; E.transSpec = transSpec;
})(window);
