// Bagan: sisip bagan berbagai jenis dengan buku kerja Excel tertanam, tab Chart Design
// (Edit Data, Switch Row/Column, Change Chart Type, Add Chart Element, Change Colors).
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, C = g.OXC, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, esc = U.esc;
  var btn = RB.btn, grp = RB.grp, row = RB.row, col = RB.col;
  var NSC = C.NSMAP.c, CT_CHART = 'application/vnd.openxmlformats-officedocument.drawingml.chart+xml', CT_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  var ACC = ['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
  var KINDS = ['barChart', 'bar3DChart', 'lineChart', 'line3DChart', 'pieChart', 'pie3DChart', 'doughnutChart', 'areaChart', 'area3DChart', 'scatterChart', 'radarChart', 'bubbleChart', 'ofPieChart', 'stockChart', 'surfaceChart'];

  // ---------- akses bagan terpilih ----------
  function chartFrame() { var n = S.sel[0]; if (!n || n.localName !== 'graphicFrame') return null; var gd = C.pth(n, 'graphic/graphicData'); return gd && /chart$/.test(at(gd, 'uri', '')) ? n : null; }
  function chartPath(fr) { fr = fr || chartFrame(); if (!fr) return null; var c = fr.getElementsByTagNameNS(NSC, 'chart')[0], rid = c && c.getAttributeNS(C.NSMAP.r, 'id'), rel = rid && S.pkg.relBy(App.curPath(), rid); return rel ? rel.target : null; }
  function cdoc(p) { return S.pkg.xml(p); }
  function plotOf(d) { return C.pth(d.documentElement, 'chart/plotArea'); }
  function groupsOf(d) { var pa = plotOf(d); return pa ? kids(pa).filter(function (k) { return KINDS.indexOf(k.localName) >= 0; }) : []; }
  function seriesOf(d) { var out = []; groupsOf(d).forEach(function (gr) { kids(gr, 'ser').forEach(function (s) { out.push(s); }); }); return out; }
  function cache(el) {
    if (!el) return [];
    var c = C.pth(el, 'numRef/numCache') || C.pth(el, 'strRef/strCache') || kid(el, 'numLit') || kid(el, 'strLit') || C.pth(el, 'multiLvlStrRef/multiLvlStrCache/lvl');
    if (!c) { var v = kid(el, 'v'); return v ? [v.textContent] : []; }
    var out = [], n = atn(kid(c, 'ptCount'), 'val', 0); kids(c, 'pt').forEach(function (p) { out[atn(p, 'idx', 0)] = kid(p, 'v') ? kid(p, 'v').textContent : ''; });
    for (var i = 0; i < Math.max(n, out.length); i++) if (out[i] == null) out[i] = '';
    return out;
  }
  function fmtCode(el) { var c = el && (C.pth(el, 'numRef/numCache') || kid(el, 'numLit')), f = c && kid(c, 'formatCode'); return f ? f.textContent : 'General'; }
  function kindOf(d) {
    var gs = groupsOf(d), g0 = gs[0]; if (!g0) return 'col';
    var n = g0.localName.replace('3D', ''), gb = at(kid(g0, 'grouping'), 'val', 'standard');
    if (n === 'barChart') return (at(kid(g0, 'barDir'), 'val', 'col') === 'bar' ? 'bar' : 'col') + (gb === 'stacked' ? '-stacked' : gb === 'percentStacked' ? '-percent' : '');
    if (n === 'lineChart') return 'line' + (gb === 'stacked' ? '-stacked' : '');
    if (n === 'areaChart') return 'area' + (gb === 'stacked' ? '-stacked' : gb === 'percentStacked' ? '-percent' : '');
    if (n === 'scatterChart') return /line/i.test(at(kid(g0, 'scatterStyle'), 'val', '')) && !/Marker$/.test(at(kid(g0, 'scatterStyle'), 'val', '')) ? 'scatter-lines' : 'scatter';
    if (n === 'radarChart') return at(kid(g0, 'radarStyle'), 'val', '') === 'filled' ? 'radar-filled' : 'radar';
    return { pieChart: 'pie', doughnutChart: 'doughnut', bubbleChart: 'bubble', ofPieChart: 'pie' }[n] || 'col';
  }
  // model data: {cats, series:[{name, vals, xs, color}], kind, scatter}
  function readModel(d) {
    var ss = seriesOf(d), k = kindOf(d), sc = /^scatter/.test(k);
    var m = { kind: k, scatter: sc, cats: [], series: [], fmt: 'General' };
    ss.forEach(function (s, i) {
      var cv = sc ? kid(s, 'xVal') : kid(s, 'cat'), vv = kid(s, sc ? 'yVal' : 'val'), sp = kid(s, 'spPr'), col = null;
      var f = sp && (kid(sp, 'solidFill') || C.pth(sp, 'ln/solidFill')); if (f && f.firstElementChild) col = C.ser(f.firstElementChild);
      var cats = cache(cv); if (i === 0) m.cats = cats; if (i === 0) m.fmt = fmtCode(vv);
      m.series.push({ name: cache(kid(s, 'tx'))[0] || ('Series ' + (i + 1)), vals: cache(vv).map(function (v) { return v === '' ? null : +v; }), color: col });
    });
    var n = Math.max(m.cats.length, Math.max.apply(null, [0].concat(m.series.map(function (s) { return s.vals.length; }))));
    for (var i = 0; i < n; i++) if (m.cats[i] == null) m.cats[i] = sc ? String(i + 1) : 'Category ' + (i + 1);
    m.series.forEach(function (s) { for (var j = 0; j < n; j++) if (s.vals[j] === undefined) s.vals[j] = null; });
    return m;
  }

  // ---------- rujukan lembar kerja ----------
  function colName(i) { var s = ''; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  function strRef(f, arr) { return '<c:strRef><c:f>' + esc(f) + '</c:f><c:strCache><c:ptCount val="' + arr.length + '"/>' + arr.map(function (v, i) { return '<c:pt idx="' + i + '"><c:v>' + esc(String(v)) + '</c:v></c:pt>'; }).join('') + '</c:strCache></c:strRef>'; }
  function numRef(f, arr, fmt) { return '<c:numRef><c:f>' + esc(f) + '</c:f><c:numCache><c:formatCode>' + esc(fmt || 'General') + '</c:formatCode><c:ptCount val="' + arr.length + '"/>' + arr.map(function (v, i) { return v == null || isNaN(v) ? '' : '<c:pt idx="' + i + '"><c:v>' + (+v) + '</c:v></c:pt>'; }).join('') + '</c:numCache></c:numRef>'; }
  function refs(m, i) {
    var n = m.cats.length, c = colName(i + 1);
    return { name: 'Sheet1!$' + c + '$1', cat: 'Sheet1!$A$2:$A$' + (n + 1), val: 'Sheet1!$' + c + '$2:$' + c + '$' + (n + 1) };
  }

  // ---------- buku kerja Excel tertanam ----------
  function xlsxBytes(m) {
    var z = new JSZip(), o = { createFolders: false }, X = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    var hd = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    function cell(ref, v, num) { if (v == null || v === '') return ''; return num && !isNaN(v) ? '<c r="' + ref + '"><v>' + (+v) + '</v></c>' : '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + esc(String(v)) + '</t></is></c>'; }
    var rows = [], n = m.cats.length, sN = m.series.length;
    var r1 = '<row r="1">' + (m.scatter ? cell('A1', 'X Values') : '') + m.series.map(function (s, i) { return cell(colName(i + 1) + '1', s.name); }).join('') + '</row>';
    rows.push(r1);
    for (var r = 0; r < n; r++) rows.push('<row r="' + (r + 2) + '">' + cell('A' + (r + 2), m.cats[r], m.scatter) + m.series.map(function (s, i) { return cell(colName(i + 1) + (r + 2), s.vals[r], true); }).join('') + '</row>');
    var dim = 'A1:' + colName(sN) + (n + 1);
    z.file('[Content_Types].xml', hd + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>', o);
    z.file('_rels/.rels', hd + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>', o);
    z.file('xl/workbook.xml', hd + '<workbook xmlns="' + X + '" xmlns:r="' + R + '"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>', o);
    z.file('xl/_rels/workbook.xml.rels', hd + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + R + '/styles" Target="styles.xml"/></Relationships>', o);
    z.file('xl/styles.xml', hd + '<styleSheet xmlns="' + X + '"><fonts count="1"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>', o);
    z.file('xl/worksheets/sheet1.xml', hd + '<worksheet xmlns="' + X + '" xmlns:r="' + R + '"><dimension ref="' + dim + '"/><sheetData>' + rows.join('') + '</sheetData></worksheet>', o);
    return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }
  function writeEmbedding(cp, m) {
    return xlsxBytes(m).then(function (bytes) {
      var d = cdoc(cp), root = d.documentElement, ed = kid(root, 'externalData'), rel = ed && S.pkg.relBy(cp, ed.getAttributeNS(C.NSMAP.r, 'id')), path;
      if (rel && /\.xlsx$/i.test(rel.target)) path = rel.target;
      else {
        var i = 1; while (S.pkg.zip.file('ppt/embeddings/Microsoft_Excel_Worksheet' + i + '.xlsx')) i++;
        path = 'ppt/embeddings/Microsoft_Excel_Worksheet' + i + '.xlsx';
        if (ed) root.removeChild(ed);
        var rid = S.pkg.addRel(cp, 'package', path);
        ed = C.fromXml(d, '<c:externalData r:id="' + rid + '"><c:autoUpdate val="0"/></c:externalData>');
        var ref = null; kids(root).forEach(function (k) { if (!ref && /^(printSettings|userShapes|extLst)$/.test(k.localName)) ref = k; }); root.insertBefore(ed, ref);
        S.pkg.touch(d);
      }
      S.pkg.zip.file(path, bytes, { createFolders: false }); S.pkg.ensureDefault('xlsx', CT_XLSX);
    });
  }

  // ---------- tulis data ke bagan (mempertahankan format seri) ----------
  function putChild(ser, el, before) { var ref = null; kids(ser).forEach(function (k) { if (!ref && before.indexOf(k.localName) >= 0) ref = k; }); ser.insertBefore(el, ref); }
  function setRefEl(ser, name, inner, before) { var d = ser.ownerDocument; kids(ser, name).forEach(function (k) { ser.removeChild(k); }); putChild(ser, C.fromXml(d, '<c:' + name + '>' + inner + '</c:' + name + '>'), before); }
  var AFTER_TX = ['spPr', 'invertIfNegative', 'pictureOptions', 'marker', 'explosion', 'dPt', 'dLbls', 'trendline', 'errBars', 'cat', 'val', 'xVal', 'yVal', 'smooth', 'shape', 'bubbleSize', 'bubble3D', 'extLst'];
  function applyData(cp, m) {
    var d = cdoc(cp), ss = seriesOf(d); if (!ss.length) return;
    // tambah atau kurangi seri
    while (ss.length < m.series.length) { var last = ss[ss.length - 1], cl = last.cloneNode(true); kids(cl, 'dPt').forEach(function (k) { cl.removeChild(k); }); last.parentNode.insertBefore(cl, last.nextSibling); ss.push(cl); }
    while (ss.length > m.series.length && ss.length > 1) { var rm = ss.pop(); rm.parentNode.removeChild(rm); }
    var maxIdx = 0;
    ss.forEach(function (ser, i) {
      var s = m.series[i], rf = refs(m, i), sc = ser.parentNode.localName === 'scatterChart' || ser.parentNode.localName === 'bubbleChart';
      kid(ser, 'idx').setAttribute('val', i); kid(ser, 'order').setAttribute('val', i); maxIdx = i;
      setRefEl(ser, 'tx', strRef(rf.name, [s.name]), AFTER_TX);
      if (sc) { setRefEl(ser, 'xVal', numRef(rf.cat, m.cats.map(function (v) { return parseFloat(v); }), 'General'), ['yVal', 'smooth', 'bubbleSize', 'bubble3D', 'extLst']); setRefEl(ser, 'yVal', numRef(rf.val, s.vals, m.fmt), ['smooth', 'bubbleSize', 'bubble3D', 'extLst']); }
      else { setRefEl(ser, 'cat', strRef(rf.cat, m.cats), ['val', 'smooth', 'shape', 'extLst']); setRefEl(ser, 'val', numRef(rf.val, s.vals, m.fmt), ['smooth', 'shape', 'extLst']); }
      if (i >= 1 && s.color === undefined && !kid(ser, 'spPr')) { }
    });
    S.pkg.touch(d);
  }

  // ---------- pembuat bagan baru ----------
  function serXml(kind, s, i, m) {
    var rf = refs(m, i), clr = s.color || '<a:schemeClr val="' + ACC[i % 6] + '"/>', line = /^(line|scatter-lines|radar)$/.test(kind) || kind === 'line-stacked', sc = /^scatter/.test(kind);
    var spPr = line ? '<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill>' + clr + '</a:solidFill><a:round/></a:ln></c:spPr>' : sc ? '<c:spPr><a:ln w="19050"><a:noFill/></a:ln></c:spPr>' : '<c:spPr><a:solidFill>' + clr + '</a:solidFill>' + (/^(pie|doughnut)/.test(kind) ? '<a:ln w="19050"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln>' : '') + '</c:spPr>';
    var marker = /^(line|radar)$/.test(kind) || kind === 'line-stacked' ? '<c:marker><c:symbol val="circle"/><c:size val="5"/><c:spPr><a:solidFill>' + clr + '</a:solidFill><a:ln w="9525"><a:solidFill>' + clr + '</a:solidFill></a:ln></c:spPr></c:marker>' : sc ? '<c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr><a:solidFill>' + clr + '</a:solidFill></c:spPr></c:marker>' : kind === 'radar-filled' ? '' : '';
    var dpts = /^(pie|doughnut)/.test(kind) ? m.cats.map(function (c, j) { return '<c:dPt><c:idx val="' + j + '"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:schemeClr val="' + ACC[j % 6] + '"/></a:solidFill><a:ln w="19050"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></c:spPr></c:dPt>'; }).join('') : '';
    var x = '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx>' + strRef(rf.name, [s.name]) + '</c:tx>' + spPr;
    if (/^(col|bar)/.test(kind)) x += '<c:invertIfNegative val="0"/>';
    x += marker + dpts;
    if (sc) x += '<c:xVal>' + numRef(rf.cat, m.cats.map(function (v) { return parseFloat(v); }), 'General') + '</c:xVal><c:yVal>' + numRef(rf.val, s.vals, m.fmt) + '</c:yVal><c:smooth val="0"/>';
    else x += '<c:cat>' + strRef(rf.cat, m.cats) + '</c:cat><c:val>' + numRef(rf.val, s.vals, m.fmt) + '</c:val>' + (/^line/.test(kind) ? '<c:smooth val="0"/>' : '');
    return x + '</c:ser>';
  }
  function axesXml(kind) {
    var txt = '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1197"><a:solidFill><a:schemeClr val="tx1"><a:lumMod val="65000"/><a:lumOff val="35000"/></a:schemeClr></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>';
    var axLn = '<c:spPr><a:noFill/><a:ln w="9525" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="tx1"><a:lumMod val="15000"/><a:lumOff val="85000"/></a:schemeClr></a:solidFill><a:round/></a:ln></c:spPr>';
    var grid = '<c:majorGridlines><c:spPr><a:ln w="9525" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="tx1"><a:lumMod val="15000"/><a:lumOff val="85000"/></a:schemeClr></a:solidFill><a:round/></a:ln></c:spPr></c:majorGridlines>';
    if (/^(pie|doughnut)/.test(kind)) return '';
    var h = /^bar/.test(kind), sc = /^scatter/.test(kind);
    if (sc) return '<c:valAx><c:axId val="500000001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>' + axLn + txt + '<c:crossAx val="500000002"/><c:crosses val="autoZero"/><c:crossBetween val="midCat"/></c:valAx>' +
      '<c:valAx><c:axId val="500000002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/>' + grid + '<c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>' + txt + '<c:crossAx val="500000001"/><c:crosses val="autoZero"/><c:crossBetween val="midCat"/></c:valAx>';
    return '<c:catAx><c:axId val="500000001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="' + (h ? 'l' : 'b') + '"/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>' + axLn + txt + '<c:crossAx val="500000002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>' +
      '<c:valAx><c:axId val="500000002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="' + (h ? 'b' : 'l') + '"/>' + grid + '<c:numFmt formatCode="' + (/percent/.test(kind) ? '0%' : 'General') + '" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>' + txt + '<c:crossAx val="500000001"/><c:crosses val="autoZero"/><c:crossBetween val="' + (/^(area|radar)/.test(kind) ? 'midCat' : 'between') + '"/></c:valAx>';
  }
  function groupXml(kind, m) {
    var ser = m.series.map(function (s, i) { return serXml(kind, s, i, m); }).join(''), ax = '<c:axId val="500000001"/><c:axId val="500000002"/>';
    var gb = /-stacked/.test(kind) ? 'stacked' : /-percent/.test(kind) ? 'percentStacked' : null;
    if (/^(col|bar)/.test(kind)) return '<c:barChart><c:barDir val="' + (/^bar/.test(kind) ? 'bar' : 'col') + '"/><c:grouping val="' + (gb || 'clustered') + '"/><c:varyColors val="0"/>' + ser + '<c:gapWidth val="' + (gb ? 150 : 219) + '"/>' + (gb ? '<c:overlap val="100"/>' : '<c:overlap val="-27"/>') + ax + '</c:barChart>';
    if (/^line/.test(kind)) return '<c:lineChart><c:grouping val="' + (gb || 'standard') + '"/><c:varyColors val="0"/>' + ser + '<c:marker val="1"/>' + ax + '</c:lineChart>';
    if (/^area/.test(kind)) return '<c:areaChart><c:grouping val="' + (gb || 'standard') + '"/><c:varyColors val="0"/>' + ser + ax + '</c:areaChart>';
    if (kind === 'pie') return '<c:pieChart><c:varyColors val="1"/>' + ser + '<c:firstSliceAng val="0"/></c:pieChart>';
    if (kind === 'doughnut') return '<c:doughnutChart><c:varyColors val="1"/>' + ser + '<c:firstSliceAng val="0"/><c:holeSize val="50"/></c:doughnutChart>';
    if (/^radar/.test(kind)) return '<c:radarChart><c:radarStyle val="' + (kind === 'radar-filled' ? 'filled' : 'marker') + '"/><c:varyColors val="0"/>' + ser + ax + '</c:radarChart>';
    if (/^scatter/.test(kind)) return '<c:scatterChart><c:scatterStyle val="' + (kind === 'scatter-lines' ? 'lineMarker' : 'lineMarker') + '"/><c:varyColors val="0"/>' + ser + ax + '</c:scatterChart>';
    return '';
  }
  function chartSpaceXml(kind, m, title) {
    var ttl = title ? '<c:title><c:tx><c:rich><a:bodyPr rot="0" spcFirstLastPara="1" vertOverflow="ellipsis" vert="horz" wrap="square" anchor="ctr" anchorCtr="1"/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1862" b="0"><a:solidFill><a:schemeClr val="tx1"><a:lumMod val="65000"/><a:lumOff val="35000"/></a:schemeClr></a:solidFill></a:defRPr></a:pPr><a:r><a:rPr lang="en-US"/><a:t>' + esc(title) + '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>' : '<c:autoTitleDeleted val="1"/>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace xmlns:c="' + NSC + '" xmlns:a="' + C.NSMAP.a + '" xmlns:r="' + C.NSMAP.r + '"><c:date1904 val="0"/><c:lang val="en-US"/><c:roundedCorners val="0"/><c:chart>' + ttl + '<c:plotArea><c:layout/>' + groupXml(kind, m) + axesXml(kind) + '<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr></c:plotArea><c:legend><c:legendPos val="' + (/^(pie|doughnut)/.test(kind) ? 'r' : 'b') + '"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr></c:chartSpace>';
  }
  function defaultModel(kind) {
    var cats = ['Category 1', 'Category 2', 'Category 3', 'Category 4'];
    if (/^(pie|doughnut)/.test(kind)) return { kind: kind, cats: ['1st Qtr', '2nd Qtr', '3rd Qtr', '4th Qtr'], series: [{ name: 'Sales', vals: [8.2, 3.2, 1.4, 1.2] }], fmt: 'General' };
    if (/^scatter/.test(kind)) return { kind: kind, scatter: true, cats: ['0.7', '1.8', '2.6'], series: [{ name: 'Y-Values', vals: [2.7, 3.2, 0.8] }], fmt: 'General' };
    return { kind: kind, cats: cats, series: [{ name: 'Series 1', vals: [4.3, 2.5, 3.5, 4.5] }, { name: 'Series 2', vals: [2.4, 4.4, 1.8, 2.8] }, { name: 'Series 3', vals: [2, 2, 3, 5] }], fmt: 'General' };
  }
  var TYPES = [
    ['col', 'Clustered Column'], ['col-stacked', 'Stacked Column'], ['col-percent', '100% Stacked Column'], ['bar', 'Clustered Bar'], ['bar-stacked', 'Stacked Bar'], ['bar-percent', '100% Stacked Bar'],
    ['line', 'Line with Markers'], ['line-stacked', 'Stacked Line'], ['area', 'Area'], ['area-stacked', 'Stacked Area'], ['pie', 'Pie'], ['doughnut', 'Doughnut'], ['radar', 'Radar'], ['radar-filled', 'Filled Radar'], ['scatter', 'Scatter']
  ];
  function typeIcon(k) {
    var c1 = '#4472c4', c2 = '#ed7d31', s = '<svg width="34" height="26" viewBox="0 0 34 26">';
    if (/^col/.test(k)) s += /stacked|percent/.test(k) ? '<rect x="5" y="10" width="6" height="14" fill="' + c1 + '"/><rect x="5" y="4" width="6" height="6" fill="' + c2 + '"/><rect x="14" y="14" width="6" height="10" fill="' + c1 + '"/><rect x="14" y="8" width="6" height="6" fill="' + c2 + '"/><rect x="23" y="12" width="6" height="12" fill="' + c1 + '"/><rect x="23" y="' + (/percent/.test(k) ? 4 : 7) + '" width="6" height="' + (/percent/.test(k) ? 8 : 5) + '" fill="' + c2 + '"/>' : '<rect x="4" y="8" width="4" height="16" fill="' + c1 + '"/><rect x="8" y="13" width="4" height="11" fill="' + c2 + '"/><rect x="15" y="4" width="4" height="20" fill="' + c1 + '"/><rect x="19" y="11" width="4" height="13" fill="' + c2 + '"/><rect x="26" y="10" width="4" height="14" fill="' + c1 + '"/>';
    else if (/^bar/.test(k)) s += '<rect x="3" y="4" width="22" height="5" fill="' + c1 + '"/><rect x="3" y="11" width="' + (/stacked|percent/.test(k) ? 14 : 28) + '" height="5" fill="' + c1 + '"/>' + (/stacked|percent/.test(k) ? '<rect x="17" y="11" width="10" height="5" fill="' + c2 + '"/><rect x="25" y="4" width="6" height="5" fill="' + c2 + '"/>' : '') + '<rect x="3" y="18" width="16" height="5" fill="' + c2 + '"/>';
    else if (/^line/.test(k)) s += '<polyline points="3,20 12,10 21,14 31,4" fill="none" stroke="' + c1 + '" stroke-width="2"/><polyline points="3,23 12,18 21,20 31,13" fill="none" stroke="' + c2 + '" stroke-width="2"/>';
    else if (/^area/.test(k)) s += '<polygon points="3,24 3,14 12,8 21,12 31,5 31,24" fill="' + c1 + '"/><polygon points="3,24 3,19 12,16 21,19 31,14 31,24" fill="' + c2 + '"/>';
    else if (k === 'pie') s += '<circle cx="17" cy="13" r="11" fill="' + c1 + '"/><path d="M17 13V2A11 11 0 0 1 27.5 16Z" fill="' + c2 + '"/>';
    else if (k === 'doughnut') s += '<circle cx="17" cy="13" r="11" fill="none" stroke="' + c1 + '" stroke-width="6"/><path d="M17 2A11 11 0 0 1 28 13" fill="none" stroke="' + c2 + '" stroke-width="6"/>';
    else if (/^radar/.test(k)) s += '<polygon points="17,2 29,10 25,24 9,24 5,10" fill="none" stroke="#999"/><polygon points="17,6 25,11 22,20 12,21 9,11" fill="' + (k === 'radar-filled' ? c1 : 'none') + '" stroke="' + c1 + '" stroke-width="2"/>';
    else s += '<circle cx="7" cy="18" r="2.5" fill="' + c1 + '"/><circle cx="14" cy="12" r="2.5" fill="' + c1 + '"/><circle cx="21" cy="15" r="2.5" fill="' + c1 + '"/><circle cx="28" cy="6" r="2.5" fill="' + c1 + '"/>';
    return s + '</svg>';
  }
  function typeGallery(anchor, onPick, title) {
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, title));
      var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(3,108px);gap:4px;padding:4px 8px';
      TYPES.forEach(function (t) { var b = U.el('button', 'mi', typeIcon(t[0]) + '<span style="font-size:11px;line-height:1.1">' + esc(t[1]) + '</span>'); b.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px'; b.onclick = function () { close(); onPick(t[0]); }; gr.appendChild(b); });
      p.appendChild(gr);
    });
  }

  // ---------- sisip bagan ----------
  function insertChart(kind, opt) {
    var m = defaultModel(kind), W = App.slideSize(), w = W.cx * 0.6, h = W.cy * 0.6, cp, frame;
    frame = App.addNode(function () {
      var i = 1; while (S.pkg.has('ppt/charts/chart' + i + '.xml')) i++; cp = 'ppt/charts/chart' + i + '.xml';
      S.pkg.addPart(cp, chartSpaceXml(kind, m, /^(pie|doughnut)/.test(kind) ? 'Sales' : 'Chart Title'), CT_CHART);
      var rid = S.pkg.addRel(App.curPath(), 'chart', cp), d = S.pkg.xml(App.curPath()), id = E.nextShapeId(d);
      var el = C.fromXml(d, '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="' + id + '" name="Chart ' + id + '"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="' + Math.round((W.cx - w) / 2) + '" y="' + Math.round((W.cy - h) / 2) + '"/><a:ext cx="' + Math.round(w) + '" cy="' + Math.round(h) + '"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="' + NSC + '" r:id="' + rid + '"/></a:graphicData></a:graphic></p:graphicFrame>');
      E.tree(d).appendChild(el); S.pkg.touch(d); return el;
    });
    return writeEmbedding(cp, m).then(function () { App.saveNow && 0; S.dirty = true; RB.show('chart'); if (!(opt && opt.noEdit)) setTimeout(function () { editData(); }, 60); return frame; });
  }
  App.insertChart = insertChart;

  // ---------- Edit Data ----------
  function editData(opts) {
    var fr = chartFrame(), cp = chartPath(fr); if (!cp) { U.toast('Select a chart first'); return; }
    var d = cdoc(cp); if (kindOf(d) === 'bubble') { U.toast('Bubble chart data cannot be edited here yet'); return; }
    var m = readModel(d);
    U.modal(function (b, close) {
      b.classList.add('wide');
      b.appendChild(U.el('h3', null, 'Edit Data'));
      var wrap = U.el('div', 'dgrid'); wrap.style.cssText = 'max-height:52vh;overflow:auto;border:1px solid #555;border-radius:4px';
      b.appendChild(wrap);
      function draw() {
        var t = '<table style="border-collapse:collapse"><tr><th style="min-width:28px"></th><th class="h">A</th>' + m.series.map(function (s, i) { return '<th class="h">' + colName(i + 1) + '</th>'; }).join('') + '</tr>';
        t += '<tr><th>1</th><td><input data-r="h" data-c="-1" value="' + (m.scatter ? 'X Values' : '') + '" disabled></td>' + m.series.map(function (s, i) { return '<td><input data-r="h" data-c="' + i + '" value="' + esc(s.name) + '"></td>'; }).join('') + '</tr>';
        m.cats.forEach(function (c, r) { t += '<tr><th>' + (r + 2) + '</th><td><input data-r="' + r + '" data-c="-1" value="' + esc(c) + '"' + (m.scatter ? ' inputmode="decimal"' : '') + '></td>' + m.series.map(function (s, i) { var v = s.vals[r]; return '<td><input data-r="' + r + '" data-c="' + i + '" inputmode="decimal" value="' + (v == null ? '' : v) + '"></td>'; }).join('') + '</tr>'; });
        wrap.innerHTML = t + '</table>';
      }
      wrap.oninput = function (e) {
        var i = e.target; if (i.tagName !== 'INPUT') return; var r = i.dataset.r, c = +i.dataset.c, v = i.value;
        if (r === 'h') { if (c >= 0) m.series[c].name = v; return; }
        r = +r; if (c < 0) m.cats[r] = v; else { var num = parseFloat(String(v).replace(',', '.')); m.series[c].vals[r] = v.trim() === '' || isNaN(num) ? null : num; }
      };
      draw();
      var tools = U.el('div'); tools.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
      [['+ Row', function () { m.cats.push(m.scatter ? String(m.cats.length + 1) : 'Category ' + (m.cats.length + 1)); m.series.forEach(function (s) { s.vals.push(null); }); }],
       ['− Row', function () { if (m.cats.length > 1) { m.cats.pop(); m.series.forEach(function (s) { s.vals.pop(); }); } }],
       ['+ Series', function () { if (/^(pie|doughnut)/.test(m.kind) && m.series.length >= 1 && m.kind === 'pie') { U.toast('A pie chart shows one series'); return; } m.series.push({ name: 'Series ' + (m.series.length + 1), vals: m.cats.map(function () { return null; }) }); }],
       ['− Series', function () { if (m.series.length > 1) m.series.pop(); }]].forEach(function (x) { var bt = U.el('button', 'chip', x[0]); bt.onclick = function () { x[1](); draw(); }; tools.appendChild(bt); });
      b.appendChild(tools);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'OK');
      c.onclick = close;
      o.onclick = function () { close(); saveModel(fr, cp, m); };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
      setTimeout(function () { var f = wrap.querySelector('input:not([disabled])'); if (f && !(opts && opts.noFocus)) f.focus(); }, 80);
    });
  }
  function saveModel(fr, cp, m, rebuildKind) {
    var keep = [fr];
    App.mutate(function () { if (rebuildKind) rebuild(cp, rebuildKind, m); else applyData(cp, m); });
    return writeEmbedding(cp, m).then(function () { S.dirty = true; App.renderStage(); App.refreshThumb(); App.select(keep); });
  }
  App.chartEditData = editData;
  App.chartSetData = function (m) { var fr = chartFrame(), cp = chartPath(fr); if (cp) return saveModel(fr, cp, m); };
  App.chartModel = function () { var cp = chartPath(); return cp ? readModel(cdoc(cp)) : null; };

  // ---------- ubah jenis ----------
  function rebuild(cp, kind, m) {
    var d = cdoc(cp), pa = plotOf(d), lay = kid(pa, 'layout'), sp = kid(pa, 'spPr');
    var tmp = C.parse(chartSpaceXml(kind, m, null)), npa = C.pth(tmp.documentElement, 'chart/plotArea');
    kids(pa).forEach(function (k) { if (k !== lay && k !== sp && k.localName !== 'dTable' && k.localName !== 'extLst') pa.removeChild(k); });
    var ref = sp || kid(pa, 'dTable') || kid(pa, 'extLst') || null;
    kids(npa).forEach(function (k) { if (k.localName === 'layout' || k.localName === 'spPr') return; pa.insertBefore(C.fromXml(d, C.ser(k)), ref); });
    var ch = kid(d.documentElement, 'chart'), lg = kid(ch, 'legend'), v3 = ['view3D', 'floor', 'sideWall', 'backWall']; kids(ch).forEach(function (k) { if (v3.indexOf(k.localName) >= 0) ch.removeChild(k); });
    if (lg && /^(pie|doughnut)/.test(kind) !== /^(pie|doughnut)/.test(m.kind)) { var lp = kid(lg, 'legendPos'); if (lp) lp.setAttribute('val', /^(pie|doughnut)/.test(kind) ? 'r' : 'b'); }
    S.pkg.touch(d); m.kind = kind;
  }
  function changeType(kind) {
    var fr = chartFrame(), cp = chartPath(fr); if (!cp) return; var d = cdoc(cp), m = readModel(d);
    if (/^scatter/.test(kind) !== !!m.scatter) { if (/^scatter/.test(kind)) { m.cats = m.cats.map(function (c, i) { var n = parseFloat(c); return isNaN(n) ? String(i + 1) : String(n); }); m.scatter = true; } else m.scatter = false; }
    if (kind === 'pie' && m.series.length > 1) m.series = m.series.slice(0, 1);
    saveModel(fr, cp, m, kind);
  }
  App.chartChangeType = changeType;
  function switchRowCol() {
    var fr = chartFrame(), cp = chartPath(fr); if (!cp) return; var m = readModel(cdoc(cp));
    if (m.scatter) { U.toast('Not available for scatter charts'); return; }
    var nm = { kind: m.kind, cats: m.series.map(function (s) { return s.name; }), series: m.cats.map(function (c, r) { return { name: c, vals: m.series.map(function (s) { return s.vals[r]; }) }; }), fmt: m.fmt };
    saveModel(fr, cp, nm, m.kind);
  }

  // ---------- elemen bagan ----------
  function chartEl(d) { return kid(d.documentElement, 'chart'); }
  var CH_ORD = ['title', 'autoTitleDeleted', 'pivotFmts', 'view3D', 'floor', 'sideWall', 'backWall', 'plotArea', 'legend', 'plotVisOnly', 'dispBlanksAs', 'showDLblsOverMax', 'extLst'];
  function putCh(ch, el) { var idx = CH_ORD.indexOf(el.localName), ref = null; kids(ch, el.localName).forEach(function (k) { ch.removeChild(k); }); kids(ch).forEach(function (k) { if (!ref && CH_ORD.indexOf(k.localName) > idx) ref = k; }); ch.insertBefore(el, ref); }
  function editChart(fn) { var fr = chartFrame(), cp = chartPath(fr); if (!cp) { U.toast('Select a chart first'); return; } var d = cdoc(cp); App.mutate(function () { fn(d, chartEl(d)); S.pkg.touch(d); }); App.renderStage(); App.refreshThumb(); App.select([fr]); }
  function setTitle(text) {
    editChart(function (d, ch) {
      if (text == null) { kids(ch, 'title').forEach(function (k) { ch.removeChild(k); }); putCh(ch, C.fromXml(d, '<c:autoTitleDeleted val="1"/>')); return; }
      putCh(ch, C.fromXml(d, '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1862" b="0"><a:solidFill><a:schemeClr val="tx1"><a:lumMod val="65000"/><a:lumOff val="35000"/></a:schemeClr></a:solidFill></a:defRPr></a:pPr><a:r><a:rPr lang="en-US"/><a:t>' + esc(text) + '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>'));
      putCh(ch, C.fromXml(d, '<c:autoTitleDeleted val="0"/>'));
    });
  }
  function titleText(d) { var t = C.pth(chartEl(d), 'title/tx/rich'); return t ? Array.prototype.map.call(t.getElementsByTagNameNS(C.NSMAP.a, 't'), function (x) { return x.textContent; }).join('') : ''; }
  function titleDialog() {
    var cp = chartPath(); if (!cp) return; var cur = titleText(cdoc(cp)) || 'Chart Title';
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Chart Title'));
      var i = U.el('input'); i.value = cur; i.style.cssText = 'width:100%;box-sizing:border-box'; b.appendChild(i);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'OK');
      c.onclick = close; o.onclick = function () { close(); setTitle(i.value.trim() || 'Chart Title'); };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { i.focus(); i.select(); }, 60);
    });
  }
  function setLegend(pos) { editChart(function (d, ch) { kids(ch, 'legend').forEach(function (k) { ch.removeChild(k); }); if (pos) putCh(ch, C.fromXml(d, '<c:legend><c:legendPos val="' + pos + '"/><c:overlay val="0"/></c:legend>')); }); }
  var DL_BEFORE = ['trendline', 'errBars', 'cat', 'val', 'xVal', 'yVal', 'smooth', 'shape', 'bubbleSize', 'bubble3D', 'extLst'];
  function setLabels(pos) {
    editChart(function (d) {
      seriesOf(d).forEach(function (s) {
        kids(s, 'dLbls').forEach(function (k) { s.removeChild(k); });
        var gk = s.parentNode.localName, gb = at(kid(s.parentNode, 'grouping'), 'val', ''), p = pos;
        if (p === 'none') { putChild(s, C.fromXml(d, '<c:dLbls><c:delete val="1"/></c:dLbls>'), DL_BEFORE); return; }
        if (/^(area|radar|doughnut|bubble)/.test(gk) || /stacked/i.test(gb) && p === 'outEnd' || /^line|^scatter/.test(gk) && /^(outEnd|inEnd)$/.test(p)) p = /^line|^scatter/.test(gk) ? 't' : (/^(area|radar|doughnut)/.test(gk) ? null : 'ctr');
        var pct = /^(pie|doughnut)/.test(gk) && pos === 'pct';
        if (pct) p = 'bestFit';
        putChild(s, C.fromXml(d, '<c:dLbls>' + (p ? '<c:dLblPos val="' + p + '"/>' : '') + '<c:showLegendKey val="0"/><c:showVal val="' + (pct ? 0 : 1) + '"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="' + (pct ? 1 : 0) + '"/><c:showBubbleSize val="0"/></c:dLbls>'), DL_BEFORE);
      });
      groupsOf(d).forEach(function (gr) { kids(gr, 'dLbls').forEach(function (k) { gr.removeChild(k); }); });
    });
  }
  function setGrid(on) {
    editChart(function (d) {
      var pa = plotOf(d); kids(pa, 'valAx').forEach(function (ax, i) {
        if (/^scatter/.test(kindOf(d)) && i === 0) return;
        kids(ax, 'majorGridlines').forEach(function (k) { ax.removeChild(k); });
        if (on) { var ref = null; kids(ax).forEach(function (k) { if (!ref && ['axId', 'scaling', 'delete', 'axPos'].indexOf(k.localName) < 0) ref = k; }); ax.insertBefore(C.fromXml(d, '<c:majorGridlines><c:spPr><a:ln w="9525"><a:solidFill><a:schemeClr val="tx1"><a:lumMod val="15000"/><a:lumOff val="85000"/></a:schemeClr></a:solidFill></a:ln></c:spPr></c:majorGridlines>'), ref); }
      });
    });
  }
  var PALETTES = [
    ['Colorful 1', function (i) { return '<a:schemeClr val="' + ACC[i % 6] + '"/>'; }],
    ['Colorful 2', function (i) { return '<a:schemeClr val="' + ACC[(i + 1) % 6] + '"/>'; }],
    ['Colorful 3', function (i) { return '<a:schemeClr val="' + ACC[(i + 2) % 6] + '"/>'; }],
    ['Colorful 4', function (i) { return '<a:schemeClr val="' + ACC[(i * 2 + 1) % 6] + '"/>'; }]
  ].concat(ACC.map(function (a, k) { return ['Monochromatic ' + (k + 1), function (i) { var steps = ['<a:shade val="58000"/>', '<a:shade val="86000"/>', '', '<a:tint val="86000"/>', '<a:tint val="58000"/>', '<a:tint val="40000"/>']; return '<a:schemeClr val="' + a + '">' + steps[i % 6] + '</a:schemeClr>'; }]; }));
  function setColors(pi) {
    var f = PALETTES[pi][1];
    editChart(function (d) {
      seriesOf(d).forEach(function (s, i) {
        var gk = s.parentNode.localName, sp = kid(s, 'spPr'), line = /^(lineChart|line3DChart|scatterChart|radarChart)$/.test(gk) && !(gk === 'radarChart' && at(kid(s.parentNode, 'radarStyle'), 'val') === 'filled');
        if (!sp) { sp = C.fromXml(d, '<c:spPr/>'); putChild(s, sp, AFTER_TX); }
        if (/^(pie|pie3D|doughnut|ofPie)Chart$/.test(gk)) {
          var n = cache(kid(s, 'val')).length; kids(s, 'dPt').forEach(function (k) { s.removeChild(k); });
          for (var j = n - 1; j >= 0; j--) { var dp = C.fromXml(d, '<c:dPt><c:idx val="' + j + '"/><c:bubble3D val="0"/><c:spPr><a:solidFill>' + f(j) + '</a:solidFill><a:ln w="19050"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln></c:spPr></c:dPt>'); var ref = null; kids(s).forEach(function (k) { if (!ref && ['dLbls', 'cat', 'val', 'extLst', 'dPt'].indexOf(k.localName) >= 0) ref = k; }); s.insertBefore(dp, ref); }
          return;
        }
        if (line) { kids(sp, 'ln').forEach(function (k) { sp.removeChild(k); }); E.putOrdered(sp, C.fromXml(d, '<a:ln w="28575" cap="rnd"><a:solidFill>' + f(i) + '</a:solidFill><a:round/></a:ln>'), E.ORD_SP); var mk = kid(s, 'marker'), msp = mk && kid(mk, 'spPr'); if (msp) { kids(msp).forEach(function (k) { msp.removeChild(k); }); msp.appendChild(C.fromXml(d, '<a:solidFill>' + f(i) + '</a:solidFill>')); } }
        else { E.putOrdered(sp, C.fromXml(d, '<a:solidFill>' + f(i) + '</a:solidFill>'), E.ORD_SP, E.FILLN); kids(s, 'dPt').forEach(function (k) { s.removeChild(k); }); }
      });
    });
  }
  function colorsMenu(anchor) {
    var th = App.theme() || { colors: {} };
    function hx(x) { var m = /val="(accent\d)"/.exec(x), base = m ? (th.colors[m[1]] || '4472C4') : '4472C4', sh = /shade val="(\d+)"/.exec(x), tn = /tint val="(\d+)"/.exec(x); if (sh) return U.shade(base, -(1 - sh[1] / 1e5)); if (tn) return U.shade(base, 1 - tn[1] / 1e5); return base; }
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'Change Colors'));
      PALETTES.forEach(function (pl, pi) {
        var b = U.el('button', 'mi', '<span style="display:flex;gap:2px">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<i class="swatch" style="background:#' + hx(pl[1](i)) + '"></i>'; }).join('') + '</span><span>' + esc(pl[0]) + '</span>');
        b.onclick = function () { close(); setColors(pi); }; p.appendChild(b);
      });
    });
  }
  function elementMenu(anchor) {
    U.menu(anchor, [
      { h: 'Chart Title' }, { t: 'None', fn: function () { setTitle(null); } }, { t: 'Above Chart…', fn: titleDialog },
      '-', { h: 'Data Labels' }, { t: 'None', fn: function () { setLabels('none'); } }, { t: 'Center', fn: function () { setLabels('ctr'); } }, { t: 'Inside End', fn: function () { setLabels('inEnd'); } }, { t: 'Outside End', fn: function () { setLabels('outEnd'); } }, { t: 'Percentage (pie)', fn: function () { setLabels('pct'); } },
      '-', { h: 'Legend' }, { t: 'None', fn: function () { setLegend(null); } }, { t: 'Right', fn: function () { setLegend('r'); } }, { t: 'Top', fn: function () { setLegend('t'); } }, { t: 'Left', fn: function () { setLegend('l'); } }, { t: 'Bottom', fn: function () { setLegend('b'); } },
      '-', { h: 'Gridlines' }, { t: 'Major Gridlines On', fn: function () { setGrid(true); } }, { t: 'Gridlines Off', fn: function () { setGrid(false); } }
    ]);
  }
  App.chartFx = { setTitle: setTitle, setLegend: setLegend, setLabels: setLabels, setGrid: setGrid, setColors: setColors, switchRowCol: switchRowCol, xlsxBytes: xlsxBytes, TYPES: TYPES };

  RB.addContext({ id: 'chart', label: 'Chart Design', before: 'table', test: function () { return !!chartFrame(); } });
  RB.tabs.chart = function () {
    return [
      grp('Chart Layouts', [btn('Add Chart Element', null, elementMenu, { big: true, car: true, glyph: '⊞' }), btn('Chart Title', null, titleDialog, { big: true, glyph: 'T' })]),
      grp('Chart Styles', [btn('Change Colors', null, colorsMenu, { big: true, car: true, glyph: '🎨' })]),
      grp('Data', [btn('Edit Data', null, function () { editData(); }, { big: true, glyph: '▦' }), btn('Switch Row/Column', null, switchRowCol, { big: true, glyph: '⇄' })]),
      grp('Type', [btn('Change Chart Type', 'chart', function (b) { typeGallery(b, changeType, 'Change Chart Type'); }, { big: true, car: true })])
    ];
  };
  // menu Insert > Chart diganti galeri jenis lengkap
  var oIns = RB.tabs.insert;
  RB.tabs.insert = function () {
    var gs = oIns();
    gs.forEach(function (gr) { Array.prototype.forEach.call(gr.querySelectorAll ? gr.querySelectorAll('button.rb') : [], function (b) { if (/^\s*Chart/.test(b.textContent)) b.onclick = function () { typeGallery(b, insertChart, 'Insert Chart'); }; }); });
    return gs;
  };
})(window);
