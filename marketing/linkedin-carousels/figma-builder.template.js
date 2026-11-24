// Figma (use_figma) builder body. build-figma-call.js prepends `const DATA = [...]`.
// Builds each carousel as one seamless panorama frame + 1080×1350 export slices + a caption card,
// on the "Carousel — AI in Software" page of the Picode LinkedIn file.
await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('9:141'));
const hex = h => { h = h.replace('#', ''); return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 }; };
const solid = (h, o = 1) => ({ type: 'SOLID', color: hex(h), opacity: o });
const grad = (a, b) => ({ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 0, 0], [0, 1, 0]], gradientStops: [{ position: 0, color: { ...hex(a), a: 1 } }, { position: 1, color: { ...hex(b), a: 1 } }] });
await Promise.all(['Regular', 'Medium', 'SemiBold', 'Bold'].flatMap(s => [figma.loadFontAsync({ family: 'Outfit', style: s }), figma.loadFontAsync({ family: 'Poppins', style: s })]));
const [logoC, btnC] = await Promise.all(['2:22', '2:30'].map(i => figma.getNodeByIdAsync(i)));
const BT = Object.keys(btnC.componentPropertyDefinitions)[0];
const S = 1080, H = 1350, pad = n => String(n).padStart(2, '0');
function T(s, fam, st, size, fill, o = {}) { const t = figma.createText(); t.fontName = { family: fam, style: st }; t.characters = s; t.fontSize = size; t.fills = [typeof fill === 'string' ? solid(fill) : fill]; if (o.lh) t.lineHeight = { unit: 'PERCENT', value: o.lh }; if (o.ls != null) t.letterSpacing = { unit: 'PERCENT', value: o.ls }; if (o.center) t.textAlignHorizontal = 'CENTER'; return t; }
function AL(dir, p = {}) { const f = figma.createAutoLayout(dir); f.fills = []; f.set(p); return f; }
function add(p, n, fill) { p.appendChild(n); if (fill) { if (n.type === 'TEXT') n.textAutoResize = 'HEIGHT'; n.layoutSizingHorizontal = 'FILL'; } return n; }
const results = [];
for (const D of DATA) {
  const N = D.slides.length, W = S * N, Y0 = 3400 + D.idx * 2800, df = D.darkFrom;
  const dk = i => df != null && i >= df;
  const HLL = grad(D.acc[0], D.acc[1]), HLD = grad('#2DD4BF', '#77E9AE');
  const lab = T(`${pad(D.idx + 1)} · ${D.name}`, 'Outfit', 'SemiBold', 64, '#0F172A'); lab.x = 0; lab.y = Y0;
  const meta = T(`${N} slides · 1080×1350 · export slices ${D.code}-01 … ${D.code}-${pad(N)} (select all → Export → PDF for LinkedIn)`, 'Poppins', 'Medium', 28, '#768091'); meta.x = 0; meta.y = Y0 + 84;
  const P = figma.createFrame(); P.name = `${D.code} — ${D.name}`; P.resize(W, H); P.x = 0; P.y = Y0 + 150; P.clipsContent = true;
  const LC = ['#F2FBFA', '#FFFFFF', '#EEF6FB'], DC = ['#0B1120', '#0B1A22', '#0D1526'];
  let st = []; for (let i = 0; i < N; i++) st.push([(i * S + 540) / W, dk(i) ? DC[i % 3] : LC[i % 3]]);
  if (df != null && df > 0 && df < N) { st.push([(df * S - 170) / W, LC[(df - 1) % 3]]); st.push([(df * S) / W, DC[df % 3]]); }
  st.sort((a, b) => a[0] - b[0]); st.unshift([0, st[0][1]]); st.push([1, st[st.length - 1][1]]);
  P.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 0, 0], [0, 1, 0]], gradientStops: st.map(([p, c]) => ({ position: p, color: { ...hex(c), a: 1 } })) }];
  const deco = figma.createFrame(); deco.name = 'Background FX'; deco.resize(W, H); deco.fills = []; P.appendChild(deco);
  for (let k = 0; k <= N; k++) { const d = dk(Math.min(k, N - 1)); const e = figma.createEllipse(); e.resize(760, 760); e.x = k * S - 380 + 140 * Math.sin(k * 1.7 + D.idx); e.y = k % 2 ? 600 : -320; e.fills = [solid(d ? (k % 2 ? '#0F766E' : '#0284C7') : (k % 2 ? '#2DD4BF' : '#38BDF8'), d ? (k % 2 ? 0.6 : 0.3) : 0.22)]; e.effects = [{ type: 'LAYER_BLUR', radius: 200, visible: true }]; deco.appendChild(e); }
  for (let k = 1; k < N; k += 2) { const d = dk(k); const r = figma.createEllipse(); r.resize(560, 560); r.x = k * S - 280; r.y = 180 + 160 * Math.sin(k + D.idx); r.fills = []; r.strokes = [solid(d ? '#2DD4BF' : '#0D9488', d ? 0.16 : 0.12)]; r.strokeWeight = 2; deco.appendChild(r); }
  const yAt = x => 1150 + 46 * Math.sin(x / 520 + D.idx) + 18 * Math.sin(x / 190);
  let pd = ''; for (let x = 0; x <= W; x += 30) pd += (x ? ' L ' : 'M ') + x + ' ' + yAt(x).toFixed(1);
  const path = figma.createNodeFromSvg(`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#2DD4BF"/><stop offset="0.5" stop-color="#38BDF8"/><stop offset="1" stop-color="#77E9AE"/></linearGradient></defs><path d="${pd}" stroke="url(#g)" stroke-width="4" stroke-linecap="round"/></svg>`);
  path.name = 'Flow Path'; P.appendChild(path); path.x = 0; path.y = 0;
  for (let k = 1; k < N; k++) { const x = k * S, y = yAt(x); const h = figma.createEllipse(); h.resize(56, 56); h.x = x - 28; h.y = y - 28; h.fills = [solid('#2DD4BF', 0.22)]; P.appendChild(h); const n = figma.createEllipse(); n.resize(22, 22); n.x = x - 11; n.y = y - 11; n.fills = [solid(dk(k) ? '#0B1120' : '#FFFFFF')]; n.strokes = [solid('#2DD4BF')]; n.strokeWeight = 5; n.effects = [{ type: 'DROP_SHADOW', color: { r: 0.18, g: 0.83, b: 0.75, a: 0.7 }, offset: { x: 0, y: 0 }, radius: 18, spread: 0, visible: true, blendMode: 'NORMAL' }]; P.appendChild(n); }
  const over = [];
  D.slides.forEach((s, i) => {
    const d = dk(i); const c = d ? { ink: '#FFFFFF', mut: '#CBD5E1', sub: '#94A3B8', eb: '#2DD4BF', hl: HLD } : { ink: '#0B111F', mut: '#4E596C', sub: '#768091', eb: '#0D9488', hl: HLL };
    const block = () => { const b = AL('VERTICAL', { name: `Slide ${pad(i + 1)} · ${s.t}`, itemSpacing: 28 }); P.appendChild(b); b.resize(904, 10); b.primaryAxisSizingMode = 'AUTO'; b.counterAxisSizingMode = 'FIXED'; b.x = i * S + 88; b.y = 96; return b; };
    const eyebrow = (b, l) => { if (!l) return; const e = AL('HORIZONTAL', { itemSpacing: 14, counterAxisAlignItems: 'CENTER' }); const r = figma.createRectangle(); r.resize(36, 2); r.fills = [solid(c.eb)]; e.appendChild(r); e.appendChild(T(l, 'Poppins', 'Medium', 22, c.eb)); b.appendChild(e); };
    const head = (b, t, h, size, center) => { const x = T(t, 'Outfit', 'SemiBold', size, c.ink, { lh: 104, ls: -2, center }); if (h && t.includes(h)) { const k = t.indexOf(h); x.setRangeFills(k, k + h.length, [c.hl]); } add(b, x, true); return x; };
    const para = (b, t, size = 30, center) => add(b, T(t, 'Poppins', 'Regular', size, c.mut, { lh: 152, center }), true);
    const card = (p = {}) => { const k = AL('VERTICAL', { cornerRadius: 26, paddingLeft: 30, paddingRight: 30, paddingTop: 26, paddingBottom: 26, itemSpacing: 12, ...p }); if (d) { k.fills = [solid('#FFFFFF', 0.06)]; k.strokes = [solid('#FFFFFF', 0.14)]; } else { k.fills = [solid('#FFFFFF')]; k.strokes = [solid('#DEE2E8')]; k.effects = [{ type: 'DROP_SHADOW', color: { r: 0.06, g: 0.09, b: 0.16, a: 0.07 }, offset: { x: 0, y: 18 }, radius: 44, spread: 0, visible: true, blendMode: 'NORMAL' }]; } k.strokeWeight = 1.5; return k; };
    const dot = (p, label, size = 50, fs = 20) => { const k = AL('HORIZONTAL', { cornerRadius: 999, primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }); k.fills = [d ? HLD : HLL]; p.appendChild(k); k.resize(size, size); k.primaryAxisSizingMode = 'FIXED'; k.counterAxisSizingMode = 'FIXED'; k.appendChild(T(label, 'Outfit', 'SemiBold', fs, d ? '#0B1120' : '#FFFFFF')); return k; };
    let b;
    if (s.t === 'cover') { b = block(); eyebrow(b, s.eb); head(b, s.title, s.hl, s.size || 110); para(b, s.sub, 30); const p = AL('HORIZONTAL', { paddingLeft: 26, paddingRight: 26, paddingTop: 12, paddingBottom: 12, cornerRadius: 999 }); p.strokes = [solid(c.eb)]; p.strokeWeight = 2; p.appendChild(T('Swipe to read →', 'Poppins', 'SemiBold', 22, c.eb)); b.appendChild(p); }
    else if (s.t === 'text') { b = block(); eyebrow(b, s.eb); head(b, s.title, s.hl, s.size || 92); para(b, s.body, 32); }
    else if (s.t === 'stat') { b = block(); eyebrow(b, s.eb); b.appendChild(T(s.big, 'Outfit', 'SemiBold', s.bigSize || 250, c.hl, { lh: 95, ls: -4 })); add(b, T(s.text, 'Outfit', 'Medium', s.textSize || 50, c.ink, { lh: 116, ls: -1 }), true); if (s.body) para(b, s.body, 30); if (s.src) b.appendChild(T(s.src, 'Poppins', 'Medium', 19, c.sub)); }
    else if (s.t === 'list') { b = block(); eyebrow(b, s.eb); head(b, s.title, s.hl, s.size || 78); const l = AL('VERTICAL', { itemSpacing: 16 }); add(b, l, true);
      s.items.forEach(([h, x], j) => { const k = card({ itemSpacing: 0 }); k.layoutMode = 'HORIZONTAL'; k.itemSpacing = 22; k.counterAxisAlignItems = 'CENTER'; add(l, k, true);
        if (s.tags) { const tg = AL('HORIZONTAL', { paddingTop: 8, paddingBottom: 8, cornerRadius: 10, primaryAxisAlignItems: 'CENTER' }); const ai = h === 'AI'; tg.fills = [solid(ai ? '#2DD4BF' : '#FBBF24', 0.18)]; k.appendChild(tg); tg.resize(128, 40); tg.primaryAxisSizingMode = 'FIXED'; tg.appendChild(T(h.toUpperCase(), 'Poppins', 'SemiBold', 17, ai ? (d ? '#2DD4BF' : '#0D9488') : (d ? '#FBBF24' : '#B45309'), { ls: 10 })); add(k, T(x, 'Poppins', 'Medium', 30, c.ink, { lh: 140 }), true); }
        else { dot(k, pad(j + 1)); const col = AL('VERTICAL', { itemSpacing: 4 }); add(k, col, true); add(col, T(h, 'Outfit', 'SemiBold', 32, c.ink, { ls: -1 }), true); add(col, T(x, 'Poppins', 'Regular', 23, c.mut, { lh: 145 }), true); } }); }
    else if (s.t === 'check') { b = block(); eyebrow(b, s.eb); head(b, s.title, s.hl, s.size || 84); const k = card({ itemSpacing: 24, paddingTop: 36, paddingBottom: 36 }); add(b, k, true);
      for (const x of s.items) { const r = AL('HORIZONTAL', { itemSpacing: 18, counterAxisAlignItems: 'CENTER' }); add(k, r, true); dot(r, '✓', 40, 18); add(r, T(x, 'Poppins', 'Medium', 27, c.ink, { lh: 140 }), true); } }
    else if (s.t === 'compare') { b = block(); eyebrow(b, s.eb); head(b, s.title, s.hl, s.size || 84); const row = AL('HORIZONTAL', { itemSpacing: 20 }); add(b, row, true);
      for (const side of [s.left, s.right]) { const k = card({ itemSpacing: 22, paddingTop: 30, paddingBottom: 36 }); row.appendChild(k); k.layoutGrow = 1; k.layoutSizingVertical = 'FILL'; if (side === s.right) { k.strokes = [solid(c.eb)]; k.strokeWeight = 2.5; }
        const hp = AL('HORIZONTAL', { paddingLeft: 18, paddingRight: 18, paddingTop: 8, paddingBottom: 8, cornerRadius: 999 }); hp.fills = [solid(side.bad ? '#FB7185' : '#2DD4BF', 0.16)]; hp.appendChild(T(side.h, 'Poppins', 'SemiBold', 22, side.bad ? (d ? '#FDA4AF' : '#BE123C') : c.eb)); k.appendChild(hp);
        for (const x of side.items) { const r = AL('HORIZONTAL', { itemSpacing: 12 }); add(k, r, true); r.appendChild(T(side.bad ? '✕' : (side.icon || '✓'), 'Poppins', 'Bold', 24, side.bad ? '#FB7185' : c.eb)); add(r, T(x, 'Poppins', 'Medium', 24, c.ink, { lh: 140 }), true); } } }
    else if (s.t === 'quote') { b = block(); b.itemSpacing = 10; b.appendChild(T('“', 'Outfit', 'SemiBold', 260, c.hl, { lh: 80 })); const q = T(s.text, 'Outfit', 'Medium', s.size || 72, c.ink, { lh: 112, ls: -1.5 }); const k = s.text.indexOf(s.hl); if (k >= 0) q.setRangeFills(k, k + s.hl.length, [c.hl]); add(b, q, true); const sp = AL('VERTICAL'); b.appendChild(sp); sp.resize(10, 24); b.appendChild(T('— ' + s.by, 'Poppins', 'Medium', 24, c.sub)); }
    else if (s.t === 'chips') { b = block(); eyebrow(b, s.eb); head(b, s.title, s.hl, s.size || 84); const k = card({ itemSpacing: 26, paddingTop: 34, paddingBottom: 34 }); add(b, k, true);
      for (const [g, list] of s.groups) { k.appendChild(T(g, 'Outfit', 'SemiBold', 28, c.ink)); const w = AL('HORIZONTAL', { layoutWrap: 'WRAP', itemSpacing: 10, counterAxisSpacing: 10 }); add(k, w, true); for (const x of list) { const ch = AL('HORIZONTAL', { paddingLeft: 22, paddingRight: 22, paddingTop: 11, paddingBottom: 11, cornerRadius: 999 }); ch.fills = [d ? solid('#FFFFFF', 0.08) : solid('#F2F5F9')]; ch.strokes = [d ? solid('#FFFFFF', 0.16) : solid('#DEE2E8')]; ch.strokeWeight = 1.5; ch.appendChild(T(x, 'Poppins', 'Medium', 22, c.ink)); w.appendChild(ch); } } }
    else if (s.t === 'cta') { b = block(); b.counterAxisAlignItems = 'CENTER'; b.itemSpacing = 34; eyebrow(b, s.eb || 'Let’s talk'); head(b, s.title, s.hl, s.size || 96, true); para(b, s.body, 28, true); const bt = btnC.createInstance(); bt.setProperties({ [BT]: s.btn || 'Start a conversation' }); b.appendChild(bt); b.appendChild(T('PiCode  ·  Bengaluru  ·  Dubai', 'Poppins', 'Medium', 22, c.sub)); const f = AL('HORIZONTAL', { paddingLeft: 24, paddingRight: 24, paddingTop: 12, paddingBottom: 12, cornerRadius: 999 }); f.fills = [solid('#2DD4BF', 0.14)]; f.appendChild(T('Follow Picode for more on AI-native engineering', 'Poppins', 'SemiBold', 20, c.eb)); b.appendChild(f); }
    b.y = Math.max(96, Math.round(96 + (1000 - b.height) * 0.42));
    if (b.y + b.height > 1090) over.push({ slide: i + 1, bottom: Math.round(b.y + b.height) });
    const ft = AL('HORIZONTAL', { name: `Footer ${pad(i + 1)}`, counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'SPACE_BETWEEN' }); P.appendChild(ft); ft.resize(904, 56); ft.primaryAxisSizingMode = 'FIXED'; ft.x = i * S + 88; ft.y = 1236;
    const lg = logoC.createInstance(); ft.appendChild(lg); lg.rescale(0.8);
    const r = AL('HORIZONTAL', { itemSpacing: 18, counterAxisAlignItems: 'CENTER' }); ft.appendChild(r); r.appendChild(T(`${pad(i + 1)} / ${pad(N)}`, 'Poppins', 'Medium', 20, d ? '#94A3B8' : '#4E596C')); if (i < N - 1) r.appendChild(T('Swipe →', 'Poppins', 'SemiBold', 20, c.eb));
    const sl = figma.createSlice(); P.appendChild(sl); sl.x = i * S; sl.y = 0; sl.resize(S, H); sl.name = `${D.code}-${pad(i + 1)}`; sl.exportSettings = [{ format: 'PNG', constraint: { type: 'SCALE', value: 1 } }];
  });
  const cap = AL('VERTICAL', { name: `${D.code} — LinkedIn caption`, itemSpacing: 22, paddingLeft: 48, paddingRight: 48, paddingTop: 44, paddingBottom: 44, cornerRadius: 28 }); cap.fills = [solid('#F8FAFC')]; cap.strokes = [solid('#DEE2E8')]; cap.strokeWeight = 2;
  cap.resize(2400, 10); cap.counterAxisSizingMode = 'FIXED'; cap.primaryAxisSizingMode = 'AUTO'; cap.x = 0; cap.y = Y0 + 150 + H + 60;
  cap.appendChild(T('LINKEDIN CAPTION', 'Poppins', 'SemiBold', 24, '#0D9488', { ls: 10 }));
  add(cap, T(D.caption, 'Poppins', 'Regular', 28, '#0B111F', { lh: 160 }), true);
  add(cap, T(D.tags, 'Poppins', 'SemiBold', 26, '#0284C7'), true);
  add(cap, T(D.first, 'Poppins', 'Regular', 24, '#4E596C'), true);
  results.push({ code: D.code, frame: P.id, caption: cap.id, capBottom: Math.round(cap.y + cap.height), over });
}
return results;
