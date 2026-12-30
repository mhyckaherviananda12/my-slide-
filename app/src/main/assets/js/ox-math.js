// Rumus. Ketikan bergaya LaTeX diubah ke OMML (format rumus PowerPoint), OMML ditampilkan sebagai MathML,
// dan OMML bisa dikembalikan ke ketikan untuk disunting lagi.
(function (g) {
  'use strict';
  var C = g.OXC, kid = C.kid, kids = C.kids, at = C.at;
  var NM = 'http://schemas.openxmlformats.org/officeDocument/2006/math', N14 = 'http://schemas.microsoft.com/office/drawing/2010/main', NMC = 'http://schemas.openxmlformats.org/markup-compatibility/2006', NA = C.NSMAP.a, NP = C.NSMAP.p;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var GREEK = 'alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ lambda λ mu μ nu ν xi ξ pi π varpi ϖ rho ρ sigma σ varsigma ς tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Upsilon Υ Phi Φ Psi Ψ Omega Ω';
  var OPS = 'times × div ÷ cdot ⋅ pm ± mp ∓ ast ∗ star ⋆ circ ∘ bullet ∙ oplus ⊕ otimes ⊗ leq ≤ le ≤ geq ≥ ge ≥ neq ≠ ne ≠ approx ≈ equiv ≡ sim ∼ simeq ≃ cong ≅ propto ∝ ll ≪ gg ≫ to → rightarrow → leftarrow ← leftrightarrow ↔ Rightarrow ⇒ Leftarrow ⇐ Leftrightarrow ⇔ iff ⇔ implies ⇒ mapsto ↦ uparrow ↑ downarrow ↓ in ∈ notin ∉ ni ∋ subset ⊂ subseteq ⊆ supset ⊃ supseteq ⊇ cup ∪ cap ∩ setminus ∖ emptyset ∅ forall ∀ exists ∃ neg ¬ land ∧ wedge ∧ lor ∨ vee ∨ infty ∞ partial ∂ nabla ∇ ldots … cdots ⋯ vdots ⋮ ddots ⋱ dots … angle ∠ perp ⊥ parallel ∥ mid ∣ degree ° prime ′ hbar ℏ ell ℓ Re ℜ Im ℑ aleph ℵ therefore ∴ because ∵ langle ⟨ rangle ⟩ lfloor ⌊ rfloor ⌋ lceil ⌈ rceil ⌉ vert | Vert ‖ triangle △ checkmark ✓';
  var NARY = { sum: ['∑', 1], prod: ['∏', 1], coprod: ['∐', 1], bigcup: ['⋃', 1], bigcap: ['⋂', 1], int: ['∫', 0], iint: ['∬', 0], iiint: ['∭', 0], oint: ['∮', 0] };
  var FUNC = 'sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh coth log ln lg exp det dim ker deg gcd arg Pr hom'.split(' '), LIMF = 'lim max min sup inf limsup liminf'.split(' ');
  var ACC = { hat: '\u0302', widehat: '\u0302', bar: '\u0305', overline: '\u0305', vec: '\u20D7', dot: '\u0307', ddot: '\u0308', tilde: '\u0303', widetilde: '\u0303', check: '\u030C', breve: '\u0306' };
  var MATS = { matrix: ['', ''], pmatrix: ['(', ')'], bmatrix: ['[', ']'], Bmatrix: ['{', '}'], vmatrix: ['|', '|'], Vmatrix: ['‖', '‖'], cases: ['{', ''], aligned: ['', ''], align: ['', ''] };
  var SYM = {}, REV = {};
  [GREEK, OPS].forEach(function (s) { var a = s.split(' '); for (var i = 0; i < a.length; i += 2) { SYM[a[i]] = a[i + 1]; if (!REV[a[i + 1]]) REV[a[i + 1]] = a[i]; } });
  ['|', '°'].forEach(function (c) { delete REV[c]; }); REV['°'] = 'degree'; REV['−'] = null;
  var BB = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ', H: 'ℍ' };

  // ---------- LaTeX ke OMML ----------
  function lex(s) {
    var out = [], i = 0;
    while (i < s.length) {
      var c = s.charAt(i);
      if (c === '\\') {
        var m = /^\\([a-zA-Z]+)\*?/.exec(s.slice(i)); if (m) { out.push({ t: 'cmd', v: m[1] }); i += m[0].length; if (/^(text|mathrm|operatorname|begin|end|textbf|mathbf|mathit)$/.test(m[1])) { var r = /^\s*\{([^{}]*)\}/.exec(s.slice(i)); if (r) { out[out.length - 1].arg = r[1]; i += r[0].length; } } continue; }
        var n = s.charAt(i + 1); i += 2; if (n === '\\') out.push({ t: 'nl' }); else if (/[,;:! ]/.test(n)) out.push({ t: 'sp', v: n === ',' ? '\u2009' : n === '!' ? '' : '\u2005' }); else if (n === '|') out.push({ t: 'ch', v: '‖' }); else if (n) out.push({ t: 'ch', v: n, lit: 1 }); continue;
      }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '{' || c === '}' || c === '^' || c === '_' || c === '&') { out.push({ t: c }); i++; continue; }
      if (c === '~') { out.push({ t: 'sp', v: '\u00A0' }); i++; continue; }
      var num = /^\d+(?:[.,]\d+)*/.exec(s.slice(i)); if (num) { out.push({ t: 'ch', v: num[0], num: 1 }); i += num[0].length; continue; }
      var cp = String.fromCodePoint(s.codePointAt(i)); out.push({ t: 'ch', v: cp === '-' ? '−' : cp === '*' ? '∗' : cp }); i += cp.length;
    }
    return out;
  }
  function R(t, sty) { return '<m:r>' + (sty ? '<m:rPr>' + (sty === 'nor' ? '<m:nor/>' : '<m:sty m:val="' + sty + '"/>') + '</m:rPr>' : '') + '<a:rPr lang="en-US" i="' + (sty ? 0 : 1) + '"' + (sty === 'b' ? ' b="1"' : '') + '><a:latin typeface="Cambria Math"/><a:ea typeface="Cambria Math"/></a:rPr><m:t>' + esc(t) + '</m:t></m:r>'; }
  var CT = '<m:ctrlPr><a:rPr lang="en-US" i="1"><a:latin typeface="Cambria Math"/></a:rPr></m:ctrlPr>';
  function V(n, v) { return '<m:' + n + ' m:val="' + esc(v) + '"/>'; }
  function toOmml(src) {
    var tk = lex(src), p = 0;
    function peek() { return tk[p]; }
    function err(m) { throw new Error(m); }
    function isRel(t) { return t && ((t.t === 'ch' && /^[=<>+−,;]$/.test(t.v)) || (t.t === 'cmd' && /^(le|leq|ge|geq|ne|neq|approx|equiv|sim|to|rightarrow|Rightarrow|implies|iff|pm|mp|propto|quad|qquad)$/.test(t.v))); }
    function group() { // satu argumen
      var t = peek(); if (!t) err('Something is missing at the end');
      if (t.t === '{') { p++; var s = seq(function (x) { return x.t === '}'; }); if (!peek()) err('A closing brace } is missing'); p++; return s; }
      return atom();
    }
    function seq(stop) { var out = ''; while (p < tk.length && !stop(peek())) out += scripted(stop); return out; }
    function endRow(x) { return x.t === '&' || x.t === 'nl' || (x.t === 'cmd' && x.v === 'end'); }
    function scripts() { var r = { sub: null, sup: null }; for (; ;) { var t = peek(); if (!t) break; if (t.t === '^') { p++; if (r.sup != null) err('Two exponents in a row need braces'); r.sup = group(); } else if (t.t === '_') { p++; if (r.sub != null) err('Two subscripts in a row need braces'); r.sub = group(); } else if (t.t === 'ch' && t.v === "'") { p++; r.sup = (r.sup || '') + R('′', 'p'); } else break; } return r; }
    function scripted(stop) {
      var t = peek();
      if (t.t === 'cmd' && NARY[t.v]) {
        p++; var lim = null; if (peek() && peek().t === 'cmd' && /^(limits|nolimits)$/.test(peek().v)) lim = tk[p++].v; var s = scripts(), body = '', und = lim ? lim === 'limits' : NARY[t.v][1];
        while (p < tk.length && !stop(peek()) && !isRel(peek())) body += scripted(stop);
        return '<m:nary><m:naryPr>' + V('chr', NARY[t.v][0]) + V('limLoc', und ? 'undOvr' : 'subSup') + (s.sub == null ? V('subHide', '1') : '') + (s.sup == null ? V('supHide', '1') : '') + CT + '</m:naryPr><m:sub>' + (s.sub || '') + '</m:sub><m:sup>' + (s.sup || '') + '</m:sup><m:e>' + body + '</m:e></m:nary>';
      }
      if (t.t === 'cmd' && (FUNC.indexOf(t.v) >= 0 || LIMF.indexOf(t.v) >= 0)) {
        p++; var f = scripts(), nm = R(t.v, 'p'), e = '';
        if (LIMF.indexOf(t.v) >= 0) { if (f.sub != null) nm = '<m:limLow><m:limLowPr>' + CT + '</m:limLowPr><m:e>' + nm + '</m:e><m:lim>' + f.sub + '</m:lim></m:limLow>'; if (f.sup != null) nm = '<m:limUpp><m:limUppPr>' + CT + '</m:limUppPr><m:e>' + nm + '</m:e><m:lim>' + f.sup + '</m:lim></m:limUpp>'; }
        else nm = wrap(nm, f);
        if (p < tk.length && !stop(peek()) && !isRel(peek())) e = scripted(stop);
        return '<m:func><m:funcPr>' + CT + '</m:funcPr><m:fName>' + nm + '</m:fName><m:e>' + e + '</m:e></m:func>';
      }
      if (t.t === '^' || t.t === '_') { var s0 = scripts(); return wrap(R('\u200B'), s0); }
      var a = t.t === '{' ? group() : atom(); return wrap(a, scripts());
    }
    function wrap(b, s) {
      if (s.sub != null && s.sup != null) return '<m:sSubSup><m:sSubSupPr>' + CT + '</m:sSubSupPr><m:e>' + b + '</m:e><m:sub>' + s.sub + '</m:sub><m:sup>' + s.sup + '</m:sup></m:sSubSup>';
      if (s.sup != null) return '<m:sSup><m:sSupPr>' + CT + '</m:sSupPr><m:e>' + b + '</m:e><m:sup>' + s.sup + '</m:sup></m:sSup>';
      if (s.sub != null) return '<m:sSub><m:sSubPr>' + CT + '</m:sSubPr><m:e>' + b + '</m:e><m:sub>' + s.sub + '</m:sub></m:sSub>'; return b;
    }
    function delim(o, c, inner) { return '<m:d><m:dPr>' + V('begChr', o) + V('endChr', c) + CT + '</m:dPr><m:e>' + inner + '</m:e></m:d>'; }
    function readDelim() { var t = tk[p++]; if (!t) err('A bracket is missing after \\left or \\right'); if (t.t === 'ch') return t.v === '.' ? '' : t.v; if (t.t === 'cmd' && SYM[t.v]) return SYM[t.v]; err('That bracket is not supported'); }
    function atom() {
      var t = tk[p++]; if (!t) err('Something is missing at the end');
      if (t.t === 'ch') { if (/^(sin|cos)$/.test(t.v)) return R(t.v, 'p'); return R(t.v, t.num ? 'p' : null); }
      if (t.t === 'sp') return t.v ? R(t.v, 'p') : '';
      if (t.t === '}') err('There is an extra closing brace }'); if (t.t === '&' || t.t === 'nl') err('& and \\\\ only work inside a matrix'); if (t.t === '^' || t.t === '_') err('Something is missing before ' + t.t);
      var v = t.v;
      if (/^(frac|dfrac|tfrac|binom)$/.test(v)) { var a = group(), b = group(), f = '<m:f><m:fPr>' + (v === 'binom' ? V('type', 'noBar') : '') + CT + '</m:fPr><m:num>' + a + '</m:num><m:den>' + b + '</m:den></m:f>'; return v === 'binom' ? delim('(', ')', f) : f; }
      if (v === 'sqrt') { var dg = null; if (peek() && peek().t === 'ch' && peek().v === '[') { p++; dg = seq(function (x) { return x.t === 'ch' && x.v === ']'; }); if (!peek()) err('A closing ] is missing'); p++; } return '<m:rad><m:radPr>' + (dg == null ? V('degHide', '1') : '') + CT + '</m:radPr><m:deg>' + (dg || '') + '</m:deg><m:e>' + group() + '</m:e></m:rad>'; }
      if (v === 'left') { var o = readDelim(), inn = seq(function (x) { return x.t === 'cmd' && x.v === 'right'; }); if (!peek()) err('\\left needs a matching \\right'); p++; return delim(o, readDelim(), inn); }
      if (v === 'right') err('\\right has no matching \\left');
      if (/^(text|textbf|mathrm|operatorname)$/.test(v)) return R(t.arg != null ? t.arg : '', v === 'text' ? 'nor' : v === 'textbf' ? 'b' : 'p');
      if (v === 'mathbf') return R(t.arg || '', 'b'); if (v === 'mathit') return R(t.arg || '');
      if (v === 'mathbb') { var q = peek(), ch = null; if (q && q.t === '{') { p++; ch = tk[p++]; if (peek() && peek().t === '}') p++; } else ch = tk[p++]; return R(BB[ch && ch.v] || (ch && ch.v) || '', 'p'); }
      if (ACC[v]) return v === 'overline' ? '<m:bar><m:barPr>' + V('pos', 'top') + CT + '</m:barPr><m:e>' + group() + '</m:e></m:bar>' : '<m:acc><m:accPr>' + V('chr', ACC[v]) + CT + '</m:accPr><m:e>' + group() + '</m:e></m:acc>';
      if (v === 'underline') return '<m:bar><m:barPr>' + V('pos', 'bot') + CT + '</m:barPr><m:e>' + group() + '</m:e></m:bar>';
      if (v === 'underbrace' || v === 'overbrace') { var ub = v === 'underbrace'; return '<m:groupChr><m:groupChrPr>' + V('chr', ub ? '⏟' : '⏞') + V('pos', ub ? 'bot' : 'top') + V('vertJc', ub ? 'top' : 'bot') + CT + '</m:groupChrPr><m:e>' + group() + '</m:e></m:groupChr>'; }
      if (v === 'boxed') return '<m:borderBox><m:borderBoxPr>' + CT + '</m:borderBoxPr><m:e>' + group() + '</m:e></m:borderBox>';
      if (v === 'quad') return R('\u2003', 'p'); if (v === 'qquad') return R('\u2003\u2003', 'p');
      if (v === 'displaystyle' || v === 'limits' || v === 'nolimits') return '';
      if (v === 'begin') {
        var mt = MATS[t.arg]; if (!mt) err('\\begin{' + (t.arg || '') + '} is not supported');
        var rows = [[]]; for (; ;) { rows[rows.length - 1].push(seq(endRow)); var e = tk[p++]; if (!e) err('\\begin{' + t.arg + '} needs \\end{' + t.arg + '}'); if (e.t === 'nl') { rows.push([]); continue; } if (e.t === 'cmd') break; }
        if (rows.length > 1 && rows[rows.length - 1].length === 1 && !rows[rows.length - 1][0]) rows.pop();
        var nc = Math.max.apply(null, rows.map(function (r) { return r.length; })), cj = /^(cases|align)/.test(t.arg) ? 'left' : 'center';
        var mx = '<m:m><m:mPr><m:mcs><m:mc><m:mcPr>' + V('count', nc) + V('mcJc', cj) + '</m:mcPr></m:mc></m:mcs>' + CT + '</m:mPr>' + rows.map(function (r) { var c = ''; for (var i = 0; i < nc; i++) c += '<m:e>' + (r[i] || '') + '</m:e>'; return '<m:mr>' + c + '</m:mr>'; }).join('') + '</m:m>';
        return mt[0] || mt[1] ? delim(mt[0], mt[1], mx) : mx;
      }
      if (SYM[v]) return R(SYM[v], /[α-ωϵϑϕϖςΑ-Ω∂]/.test(SYM[v]) && !/[Α-Ω]/.test(SYM[v]) ? null : 'p');
      err('\\' + v + ' is not a known command');
    }
    var out = ''; while (p < tk.length) out += scripted(function () { return false; });
    return out;
  }
  // rapikan run beruntun supaya berkas ringkas
  function ommlXml(src) { return '<m:oMath xmlns:m="' + NM + '" xmlns:a="' + NA + '">' + toOmml(src) + '</m:oMath>'; }

  // ---------- OMML ke MathML ----------
  function pr(n, name, attr, d) { var q = kid(n, name + 'Pr'), e = q && kid(q, attr); if (!e) return d; var v = e.getAttributeNS(NM, 'val'); if (v == null || v === '') v = e.getAttribute('m:val') || e.getAttribute('val'); return v == null ? (d === undefined ? '1' : (e.hasAttributes() ? '' : '1')) : v; }
  function on(v) { return v === '1' || v === 'on' || v === 'true'; }
  function mrow(n) { if (!n) return '<mrow></mrow>'; return '<mrow>' + kids(n).map(conv).join('') + '</mrow>'; }
  var OPRE = /[=<>+\-−±∓×÷⋅∗⋆∘∙⊕⊗≤≥≠≈≡∼≃≅∝≪≫→←↔⇒⇐⇔↦↑↓∈∉∋⊂⊆⊃⊇∪∩∖∀∃¬∧∨∴∵∣∥⊥,;:!|()\[\]{}‖⟨⟩⌊⌋⌈⌉\/…⋯]/;
  function run(n) {
    var t = kid(n, 't'), s = t ? t.textContent : '', rp = kid(n, 'rPr'), sty = rp && kid(rp, 'sty'), sv = sty ? (sty.getAttributeNS(NM, 'val') || sty.getAttribute('m:val') || 'i') : null, nor = rp && kid(rp, 'nor'), out = '', ar = null;
    kids(n).forEach(function (c) { if (c.localName === 'rPr' && c.namespaceURI === NA) ar = c; });
    var css = ''; if (sv === 'b' || sv === 'bi') css += 'font-weight:700;'; if (ar) { var sf = kid(ar, 'solidFill'), rg = sf && kid(sf, 'srgbClr'); if (rg) css += 'color:#' + rg.getAttribute('val') + ';'; }
    var stl = css ? ' style="' + css + '"' : '';
    if (nor) return '<mtext' + stl + '>' + esc(s).replace(/ /g, '\u00A0') + '</mtext>';
    var plain = sv === 'p' || sv === 'b';
    if (plain && /^[A-Za-z]{2,}$/.test(s)) return '<mi' + stl + '>' + esc(s) + '</mi>';
    var re = /\d+(?:[.,]\d+)*|[\s\S]/gu, m;
    while ((m = re.exec(s))) {
      var c = m[0];
      if (/^\d/.test(c)) out += '<mn' + stl + '>' + c + '</mn>';
      else if (/^[\u2000-\u200A\u00A0 ]$/.test(c)) out += '<mspace width="' + ({ '\u2003': 1, '\u2009': 0.17, '\u2005': 0.25 }[c] || 0.28) + 'em"></mspace>';
      else if (c === '\u200B') out += '<mrow></mrow>';
      else if (c === '′') out += '<mo' + stl + ' lspace="0" rspace="0">′</mo>';
      else if (OPRE.test(c)) out += '<mo' + stl + (/[()\[\]{}|‖⟨⟩⌊⌋⌈⌉]/.test(c) ? ' stretchy="false"' : '') + '>' + esc(c === '-' ? '−' : c) + '</mo>';
      else out += '<mi' + stl + (plain ? ' mathvariant="normal"' : '') + '>' + esc(c) + '</mi>';
    }
    return out;
  }
  function conv(n) {
    var l = n.localName, e = kid(n, 'e');
    switch (l) {
      case 'r': return n.namespaceURI === NM ? run(n) : '';
      case 'f': { var ty = pr(n, 'f', 'type', 'bar'), a = mrow(kid(n, 'num')), b = mrow(kid(n, 'den')); if (ty === 'lin' || ty === 'skw') return '<mrow>' + a + '<mo>/</mo>' + b + '</mrow>'; return '<mfrac' + (ty === 'noBar' ? ' linethickness="0"' : '') + '>' + a + b + '</mfrac>'; }
      case 'sSup': return '<msup>' + mrow(e) + mrow(kid(n, 'sup')) + '</msup>';
      case 'sSub': return '<msub>' + mrow(e) + mrow(kid(n, 'sub')) + '</msub>';
      case 'sSubSup': return '<msubsup>' + mrow(e) + mrow(kid(n, 'sub')) + mrow(kid(n, 'sup')) + '</msubsup>';
      case 'sPre': return '<mmultiscripts>' + mrow(e) + '<mprescripts></mprescripts>' + mrow(kid(n, 'sub')) + mrow(kid(n, 'sup')) + '</mmultiscripts>';
      case 'rad': { var dh = on(pr(n, 'rad', 'degHide', '0')), dg = kid(n, 'deg'); return dh || !dg || !kids(dg).length ? '<msqrt>' + mrow(e) + '</msqrt>' : '<mroot>' + mrow(e) + mrow(dg) + '</mroot>'; }
      case 'nary': {
        var chr = pr(n, 'nary', 'chr', '∫'), und = pr(n, 'nary', 'limLoc', chr === '∫' ? 'subSup' : 'undOvr') === 'undOvr', hs = on(pr(n, 'nary', 'subHide', '0')), hp = on(pr(n, 'nary', 'supHide', '0')), op = '<mo largeop="true"' + (und ? ' movablelimits="false"' : '') + ' stretchy="false">' + esc(chr) + '</mo>', sb = mrow(kid(n, 'sub')), sp = mrow(kid(n, 'sup')), h;
        if (hs && hp) h = op; else if (hs) h = und ? '<mover>' + op + sp + '</mover>' : '<msup>' + op + sp + '</msup>'; else if (hp) h = und ? '<munder>' + op + sb + '</munder>' : '<msub>' + op + sb + '</msub>'; else h = und ? '<munderover>' + op + sb + sp + '</munderover>' : '<msubsup>' + op + sb + sp + '</msubsup>';
        return '<mrow>' + h + mrow(e) + '</mrow>';
      }
      case 'd': { var o = pr(n, 'd', 'begChr', '('), c = pr(n, 'd', 'endChr', ')'), sep = pr(n, 'd', 'sepChr', '|'); return '<mrow>' + (o ? '<mo fence="true" stretchy="true" form="prefix">' + esc(o) + '</mo>' : '') + kids(n, 'e').map(mrow).join('<mo>' + esc(sep || '|') + '</mo>') + (c ? '<mo fence="true" stretchy="true" form="postfix">' + esc(c) + '</mo>' : '') + '</mrow>'; }
      case 'm': { var jc = 'center', q = kid(n, 'mPr'), j = q && q.getElementsByTagNameNS(NM, 'mcJc')[0]; if (j) jc = j.getAttributeNS(NM, 'val') || jc; return '<mtable>' + kids(n, 'mr').map(function (r) { return '<mtr>' + kids(r, 'e').map(function (x) { return '<mtd style="text-align:' + (/left|right/.test(jc) ? jc : 'center') + ';padding:.25em .45em">' + mrow(x) + '</mtd>'; }).join('') + '</mtr>'; }).join('') + '</mtable>'; }
      case 'eqArr': return '<mtable>' + kids(n, 'e').map(function (x) { return '<mtr><mtd style="text-align:left;padding:.2em 0">' + mrow(x) + '</mtd></mtr>'; }).join('') + '</mtable>';
      case 'func': return '<mrow>' + mrow(kid(n, 'fName')) + '<mspace width="0.17em"></mspace>' + mrow(e) + '</mrow>';
      case 'limLow': return '<munder>' + mrow(e) + mrow(kid(n, 'lim')) + '</munder>';
      case 'limUpp': return '<mover>' + mrow(e) + mrow(kid(n, 'lim')) + '</mover>';
      case 'acc': { var ac = pr(n, 'acc', 'chr', '\u0302'), am = { '\u0302': '^', '\u0305': '¯', '\u20D7': '→', '\u0307': '˙', '\u0308': '¨', '\u0303': '~', '\u030C': 'ˇ', '\u0306': '˘' }[ac] || ac; return '<mover accent="true">' + mrow(e) + '<mo stretchy="' + (am === '→' ? 'true' : 'false') + '">' + esc(am) + '</mo></mover>'; }
      case 'bar': return pr(n, 'bar', 'pos', 'bot') === 'top' ? '<mover>' + mrow(e) + '<mo stretchy="true">‾</mo></mover>' : '<munder>' + mrow(e) + '<mo stretchy="true">_</mo></munder>';
      case 'groupChr': { var gc = pr(n, 'groupChr', 'chr', '⏟'), gp = pr(n, 'groupChr', 'pos', 'bot'); return gp === 'top' ? '<mover>' + mrow(e) + '<mo stretchy="true">' + esc(gc) + '</mo></mover>' : '<munder>' + mrow(e) + '<mo stretchy="true">' + esc(gc) + '</mo></munder>'; }
      case 'borderBox': return '<mrow style="border:.06em solid currentColor;padding:.2em">' + mrow(e) + '</mrow>';
      case 'oMath': case 'box': case 'phant': return mrow(l === 'oMath' ? n : e);
      default: return /Pr$/.test(l) ? '' : (kids(n).length ? mrow(n) : '');
    }
  }
  function mathsOf(n) { if (n.localName === 'oMath') return [n]; return Array.prototype.slice.call(n.getElementsByTagNameNS(NM, 'oMath')); }
  function toMathml(n, inline) { var ms = mathsOf(n); return ms.map(function (m) { return '<math xmlns="http://www.w3.org/1998/Math/MathML" class="omath"' + (inline ? '' : ' display="block"') + '>' + mrow(m) + '</math>'; }).join(''); }
  function justOf(n) { var j = n.getElementsByTagNameNS(NM, 'jc')[0]; return j ? (j.getAttributeNS(NM, 'val') || 'centerGroup') : 'centerGroup'; }

  // ---------- OMML ke LaTeX ----------
  function L(n) { return n ? kids(n).map(lat).join('').replace(/\s+/g, ' ').trim() : ''; }
  function latRun(n) {
    var s = kid(n, 't') ? kid(n, 't').textContent : '', rp = kid(n, 'rPr'), sty = rp && kid(rp, 'sty'), sv = sty && sty.getAttributeNS(NM, 'val'); if (rp && kid(rp, 'nor')) return '\\text{' + s + '}'; if (sv === 'b') return '\\mathbf{' + s + '}';
    if (sv === 'p' && /^[A-Za-z]{2,}$/.test(s)) return FUNC.indexOf(s) >= 0 || LIMF.indexOf(s) >= 0 ? '\\' + s + ' ' : '\\mathrm{' + s + '}';
    return Array.from(s).map(function (c) { if (c === '−') return '-'; if (c === '′') return "'"; if (c === '\u200B') return '{}'; if (c === '\u2003') return '\\quad '; if (c === '\u2009') return '\\,'; if (c === '\u2005') return '\\;'; if (/[{}%&#$_]/.test(c)) return '\\' + c; for (var k in BB) if (BB[k] === c) return '\\mathbb{' + k + '}'; return REV[c] ? '\\' + REV[c] + ' ' : c; }).join('');
  }
  function B(x) { return '{' + x + '}'; }
  function base(e) { var x = L(e), k = e ? kids(e) : []; return (x.length === 1 || (k.length === 1 && /^\\[a-zA-Z]+$/.test(x)) || (k.length === 1 && k[0].localName === 'd') || (k.length === 1 && /^\d+$/.test(x))) ? x : B(x); }
  function dl(c) { return c ? (REV[c] && !/[|]/.test(c) ? '\\' + REV[c] + ' ' : /[{}]/.test(c) ? '\\' + c : c === '‖' ? '\\|' : c) : '.'; }
  function lat(n) {
    var l = n.localName, e = kid(n, 'e'), i;
    switch (l) {
      case 'r': return n.namespaceURI === NM ? latRun(n) : '';
      case 'f': return (pr(n, 'f', 'type', 'bar') === 'noBar' ? '\\binom' : '\\frac') + B(L(kid(n, 'num'))) + B(L(kid(n, 'den')));
      case 'sSup': i = L(kid(n, 'sup')); return base(e) + (/^'+$/.test(i) ? i : '^' + B(i)); case 'sSub': return base(e) + '_' + B(L(kid(n, 'sub'))); case 'sSubSup': return base(e) + '_' + B(L(kid(n, 'sub'))) + '^' + B(L(kid(n, 'sup')));
      case 'rad': return '\\sqrt' + (on(pr(n, 'rad', 'degHide', '0')) || !L(kid(n, 'deg')) ? '' : '[' + L(kid(n, 'deg')) + ']') + B(L(e));
      case 'nary': { var ch = pr(n, 'nary', 'chr', '∫'), nm = 'int'; for (var k in NARY) if (NARY[k][0] === ch) nm = k; var a = L(kid(n, 'sub')), b = L(kid(n, 'sup')), und = pr(n, 'nary', 'limLoc', NARY[nm][1] ? 'undOvr' : 'subSup') === 'undOvr'; return '\\' + nm + (und !== !!NARY[nm][1] ? (und ? '\\limits' : '\\nolimits') : '') + (a ? '_' + B(a) : '') + (b ? '^' + B(b) : '') + ' ' + L(e) + ' '; }
      case 'd': { var es = kids(n, 'e'), k1 = es[0] && kids(es[0]).filter(function (x) { return !/Pr$/.test(x.localName); }), o = pr(n, 'd', 'begChr', '('), c = pr(n, 'd', 'endChr', ')');
        if (k1 && k1.length === 1 && k1[0].localName === 'm') for (var mk in MATS) if (MATS[mk][0] === o && MATS[mk][1] === c && (o || c)) return mat(k1[0], mk);
        if (k1 && k1.length === 1 && k1[0].localName === 'f' && pr(k1[0], 'f', 'type', 'bar') === 'noBar' && o === '(') return lat(k1[0]);
        return '\\left' + dl(o) + ' ' + es.map(L).join(' ' + pr(n, 'd', 'sepChr', '|') + ' ') + '\\right' + dl(c) + ' '; }
      case 'm': return mat(n, 'matrix'); case 'eqArr': return '\\begin{aligned}' + kids(n, 'e').map(L).join(' \\\\ ') + '\\end{aligned}';
      case 'func': return L(kid(n, 'fName')) + ' ' + B(L(e)); case 'limLow': return L(e) + '_' + B(L(kid(n, 'lim'))); case 'limUpp': return L(e) + '^' + B(L(kid(n, 'lim')));
      case 'acc': { var ac = pr(n, 'acc', 'chr', '\u0302'); for (var q in ACC) if (ACC[q] === ac && !/^(wide|over)/.test(q)) return '\\' + q + B(L(e)); return L(e); }
      case 'bar': return (pr(n, 'bar', 'pos', 'bot') === 'top' ? '\\overline' : '\\underline') + B(L(e)); case 'groupChr': return (pr(n, 'groupChr', 'pos', 'bot') === 'top' ? '\\overbrace' : '\\underbrace') + B(L(e)); case 'borderBox': return '\\boxed' + B(L(e));
      default: return /Pr$/.test(l) ? '' : L(n);
    }
  }
  function mat(n, k) { return '\\begin{' + k + '}' + kids(n, 'mr').map(function (r) { return kids(r, 'e').map(L).join(' & '); }).join(' \\\\ ') + '\\end{' + k + '}'; }
  function toLatex(n) { return mathsOf(n).map(L).join(' '); }

  // ---------- pembungkus AlternateContent pada slide ----------
  var RX = /^ppt\/(slides|slideLayouts|slideMasters)\/[^/]+\.xml$/;
  function isMath(n) { return n.localName === 'm' && n.namespaceURI === N14; }
  // saat dibuka, bentuk berisi rumus dikeluarkan dari mc:AlternateContent supaya bisa disunting biasa
  function unwrap(d) {
    var l = Array.prototype.slice.call(d.getElementsByTagNameNS(NMC, 'AlternateContent')), n = 0;
    l.forEach(function (ac) { var ch = kid(ac, 'Choice'); if (!ch || !ch.getElementsByTagNameNS(N14, 'm').length) return; var inner = kids(ch); if (!inner.length || !inner.every(function (x) { return x.localName === 'sp'; })) return; inner.forEach(function (x) { ac.parentNode.insertBefore(x, ac); }); ac.parentNode.removeChild(ac); n++; });
    return n;
  }
  function hasMath(d) { return d.getElementsByTagNameNS(N14, 'm').length > 0; }
  // saat disimpan, dibungkus lagi. Fallback berisi teks biasa untuk aplikasi yang tidak mengenal rumus
  function wrapDoc(d) {
    var c = d.cloneNode(true), ms = Array.prototype.slice.call(c.getElementsByTagNameNS(N14, 'm')), done = [];
    ms.forEach(function (m) {
      var sp = m; while (sp && !(sp.localName === 'sp' && sp.namespaceURI === NP)) sp = sp.parentNode; if (!sp || done.indexOf(sp) >= 0) return; done.push(sp);
      for (var a = sp.parentNode; a; a = a.parentNode) if (a.localName === 'AlternateContent') return;
      var ac = c.createElementNS(NMC, 'mc:AlternateContent'), ch = c.createElementNS(NMC, 'mc:Choice'), fb = c.createElementNS(NMC, 'mc:Fallback'), f = sp.cloneNode(true);
      ch.setAttributeNS('http://www.w3.org/2000/xmlns/', 'xmlns:a14', N14); ch.setAttribute('Requires', 'a14');
      Array.prototype.slice.call(f.getElementsByTagNameNS(N14, 'm')).forEach(function (x) { var r = C.fromXml(c, '<a:r xmlns:a="' + NA + '"><a:rPr lang="en-US"/><a:t>' + esc(linear(x)) + '</a:t></a:r>'); x.parentNode.replaceChild(r, x); });
      sp.parentNode.insertBefore(ac, sp); ch.appendChild(sp); fb.appendChild(f); ac.appendChild(ch); ac.appendChild(fb);
    });
    return c;
  }
  // bentuk satu baris yang masih terbaca, misalnya (a)/(b) dan x^2
  function LN(n) { return n ? kids(n).map(ln).join('') : ''; }
  function par(s) { return Array.from(s).length > 1 && !/^[\p{L}\p{N}]+$/u.test(s) ? '(' + s + ')' : s; }
  function ln(n) {
    var l = n.localName, e = kid(n, 'e'), a, b;
    switch (l) {
      case 'r': return n.namespaceURI === NM && kid(n, 't') ? kid(n, 't').textContent.replace('\u200B', '') : '';
      case 'f': return par(LN(kid(n, 'num'))) + '/' + par(LN(kid(n, 'den')));
      case 'sSup': b = LN(kid(n, 'sup')); return LN(e) + (/^′+$/.test(b) ? b : '^' + par(b)); case 'sSub': return LN(e) + '_' + par(LN(kid(n, 'sub'))); case 'sSubSup': return LN(e) + '_' + par(LN(kid(n, 'sub'))) + '^' + par(LN(kid(n, 'sup')));
      case 'rad': return (on(pr(n, 'rad', 'degHide', '0')) ? '√' : LN(kid(n, 'deg')) + '√') + '(' + LN(e) + ')';
      case 'nary': a = LN(kid(n, 'sub')); b = LN(kid(n, 'sup')); return ' ' + pr(n, 'nary', 'chr', '∫') + (a ? '_' + par(a) : '') + (b ? '^' + par(b) : '') + ' ' + LN(e);
      case 'd': return pr(n, 'd', 'begChr', '(') + kids(n, 'e').map(LN).join('|') + pr(n, 'd', 'endChr', ')');
      case 'm': return kids(n, 'mr').map(function (r) { return kids(r, 'e').map(LN).join(', '); }).join('; '); case 'eqArr': return kids(n, 'e').map(LN).join('; ');
      case 'func': return LN(kid(n, 'fName')) + '(' + LN(e) + ')'; case 'limLow': return LN(e) + '_' + par(LN(kid(n, 'lim'))); case 'limUpp': return LN(e) + '^' + par(LN(kid(n, 'lim')));
      default: return /Pr$/.test(l) ? '' : LN(n);
    }
  }
  function linear(n) { return mathsOf(n).map(LN).join(' ').replace(/\s+/g, ' ').trim(); }
  function plain(n) { return Array.prototype.map.call(n.getElementsByTagNameNS(NM, 't'), function (t) { return t.textContent; }).join(''); }
  // elemen a14:m siap taruh di dalam a:p
  function mathEl(doc, src, inline, jc) { return C.fromXml(doc, '<a14:m xmlns:a14="' + N14 + '">' + (inline ? ommlXml(src) : '<m:oMathPara xmlns:m="' + NM + '"><m:oMathParaPr><m:jc m:val="' + (jc || 'centerGroup') + '"/></m:oMathParaPr>' + ommlXml(src) + '</m:oMathPara>') + '</a14:m>'); }
  g.OXMATH = { toOmml: toOmml, ommlXml: ommlXml, toMathml: toMathml, toLatex: toLatex, unwrap: unwrap, wrapDoc: wrapDoc, hasMath: hasMath, isMath: isMath, mathEl: mathEl, plain: plain, linear: linear, justOf: justOf, RX: RX, SYM: SYM, preview: function (src) { var d = C.parse(ommlXml(src)); return toMathml(d.documentElement); } };
})(window);
