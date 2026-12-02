/* ===================== demos-more.js : tools added with Chapter 7 and the outline topics filled in later =====================
   Chapter 9 segmentation, Chapter 10 frame allocation / working set / buddy system, Chapter 7 readers–writers,
   crash recovery and serializability. Uses the helpers of demos-mid.js (demoBox, btn, chip, stepper). */

/* ---------- Chapter 7: the dining table ---------- */
FIGS['dining'] = () => {
  const k = [], cx = 210, cy = 200, N = 5;
  k.push(C(cx, cy, 120, null, { cls: 'dg-fill3' }), C(cx, cy, 34, 'rice', { cls: 'dg-fill2' }));
  for (let i = 0; i < N; i++) {
    const a = i * 2 * Math.PI / N, ac = (i - 0.5) * 2 * Math.PI / N;
    const px = cx + 160 * Math.sin(a), py = cy - 160 * Math.cos(a);
    k.push(C(px, py, 30, 'P' + i, { cls: 'dg-fill1' }));
    const p1 = [cx + 52 * Math.sin(ac), cy - 52 * Math.cos(ac)], p2 = [cx + 108 * Math.sin(ac), cy - 108 * Math.cos(ac)];
    k.push(L([p1, p2], { cls: 'dg-chop' }), TX(cx + 92 * Math.sin(ac + 0.22), cy - 92 * Math.cos(ac + 0.22), String(i), 'dg-s'));
  }
  return D.svg(420, 400, 'Five philosophers around a table; chopstick i lies between philosophers i − 1 and i', k, { scale: 1 });
};

/* ---------- Chapter 9: segmentation figures ---------- */
FIGS['seg-user'] = () => {
  const k = [R(10, 10, 380, 300, null, { cls: 'dg-fill3', rx: 8 }), TX(200, 30, 'logical address space', 'dg-s')];
  [['subroutine', 40, 60, 110, 70, 'dg-fill1'], ['stack', 240, 50, 110, 90, 'dg-fill2'], ['symbol\ntable', 50, 170, 100, 110, 'dg-fill2'], ['main\nprogram', 175, 160, 90, 120, 'dg-fill1'], ['Sqrt', 290, 180, 80, 60, 'dg-fill1']]
    .forEach(([lab, x, y, w, hh, cls]) => k.push(R(x, y, w, hh, lab, { cls, rx: 4, tcls: 'dg-t2' })));
  return D.svg(400, 320, 'Segments of a program: subroutine, stack, symbol table, main program, Sqrt', k, { scale: 1 });
};
FIGS['seg-example'] = () => {
  const SEG = [[0, 1400, 1000], [1, 6300, 400], [2, 4300, 400], [3, 3200, 1100], [4, 4700, 1000]], y = (a) => 20 + (a - 1400) / 6000 * 330, k = [];
  k.push(R(120, 20, 120, 330, null, { cls: 'dg-fill3', rx: 2 }));
  SEG.forEach(([s, b, l]) => { k.push(R(120, y(b), 120, y(b + l) - y(b), 'segment ' + s, { cls: s % 2 ? 'dg-fill2' : 'dg-fill1', rx: 2, tcls: 'dg-t2' }), TX(112, y(b), String(b), 'dg-s', 'end')); });
  k.push(TX(112, y(7400), '7400', 'dg-s', 'end'), TX(180, 368, 'physical memory', 'dg-s'));
  return D.svg(300, 380, 'Physical memory: segment 0 at 1400, 3 at 3200, 2 at 4300, 4 at 4700, 1 at 6300', k, { scale: 1 });
};

/* ---------- Chapter 10: thrashing and buddy figures ---------- */
FIGS['thrashing'] = () => {
  const k = [], X = (x) => 60 + x * 340, Y = (v) => 250 - v * 210;
  k.push(L([[60, 20], [60, 250], [410, 250]], { cls: 'dg-thin' }));
  const pts = []; for (let i = 0; i <= 40; i++) { const x = i / 40, v = x < 0.62 ? 0.95 * (1 - Math.exp(-4.2 * x / 0.62)) : 0.95 * (1 - Math.exp(-4.2)) * Math.exp(-(((x - 0.62) / 0.16) ** 2)); pts.push([X(x), Y(v)]); }
  k.push(L(pts, { cls: 'dg-acc' }), L([[X(0.66), 30], [X(0.66), 250]], { cls: 'dg-thin', dash: true }), TX(X(0.82), 60, 'thrashing', 'dg-t dg-badt'));
  k.push(TX(235, 274, 'degree of multiprogramming', 'dg-s'), TX(24, 135, 'CPU\nutilization', 'dg-s'));
  return D.svg(430, 290, 'CPU utilization against the degree of multiprogramming: it rises, peaks, then falls sharply when thrashing starts', k, { scale: 1.1 });
};
FIGS['buddy'] = () => {
  const k = [], W = 480, x0 = 20, rowH = 46;
  const rows = [[[0, 256, '256 KB']], [[0, 128, 'A_L 128 KB'], [128, 128, 'A_R 128 KB']], [[0, 64, 'B_L 64 KB'], [64, 64, 'B_R 64 KB']], [[0, 32, 'C_L 32 KB', 1], [32, 32, 'C_R 32 KB']]];
  rows.forEach((r, i) => r.forEach(([s, n, lab, use]) => k.push(R(x0 + s / 256 * W, 14 + i * (rowH + 14), n / 256 * W, rowH, lab.replace('_L', 'ʟ').replace('_R', 'ʀ'), { cls: use ? 'dg-fill2' : i === 0 ? 'dg-fill3' : 'dg-fill1', rx: 2, tcls: 'dg-t2' }))));
  k.push(TX(x0 + 16 / 256 * W, 14 + 4 * (rowH + 14) + 6, '↑ 21 KB request', 'dg-s', 'start'));
  return D.svg(520, 270, 'Buddy system: 256 KB split into 128, 64 and 32 KB buddies; one 32 KB block serves the 21 KB request', k, { scale: 1.1 });
};

/* ---------- Chapter 7: the first readers–writers solution, one event at a time ---------- */
DEMOS['rw-step'] = (root) => {
  const S = [
    { e: 'Start', rw: 1, mx: 1, rc: 0, inn: [], w: [], t: 'Nobody is using the data. <code>rw_mutex = 1</code>, <code>read_count = 0</code>.' },
    { e: 'R1 arrives', rw: 0, mx: 1, rc: 1, inn: ['R1'], w: [], t: 'R1 makes <code>read_count</code> 1. As the <b>first reader</b> it calls <code>wait(rw_mutex)</code>, which takes rw_mutex for all readers.' },
    { e: 'R2 arrives', rw: 0, mx: 1, rc: 2, inn: ['R1', 'R2'], w: [], t: '<code>read_count</code> becomes 2. R2 is not the first reader, so it skips <code>wait(rw_mutex)</code> and reads alongside R1.' },
    { e: 'W1 arrives', rw: 0, mx: 1, rc: 2, inn: ['R1', 'R2'], w: ['W1'], t: 'W1 calls <code>wait(rw_mutex)</code>. The readers hold it, so <b>W1 blocks</b>.' },
    { e: 'R3 arrives', rw: 0, mx: 1, rc: 3, inn: ['R1', 'R2', 'R3'], w: ['W1'], t: 'R3 enters at once (<code>read_count</code> = 3) although W1 has been waiting longer. Readers get priority here.' },
    { e: 'R1 leaves', rw: 0, mx: 1, rc: 2, inn: ['R2', 'R3'], w: ['W1'], t: '<code>read_count</code> = 2. Not the last reader, so rw_mutex stays taken.' },
    { e: 'R2 leaves', rw: 0, mx: 1, rc: 1, inn: ['R3'], w: ['W1'], t: '<code>read_count</code> = 1. W1 still waits.' },
    { e: 'R3 leaves', rw: 0, mx: 1, rc: 0, inn: ['W1'], w: [], t: 'R3 is the <b>last reader</b>: <code>read_count</code> = 0, so it calls <code>signal(rw_mutex)</code>. W1 wakes up and writes alone.' },
    { e: 'R4 arrives', rw: 0, mx: 0, rc: 1, inn: ['W1'], w: ['R4'], t: 'R4 takes <code>mutex</code>, makes <code>read_count</code> 1 and, as the first reader, waits on rw_mutex <b>while still holding mutex</b>. Any other reader now queues on mutex.' },
    { e: 'W1 leaves', rw: 0, mx: 1, rc: 1, inn: ['R4'], w: [], t: 'W1 calls <code>signal(rw_mutex)</code>. R4 wakes, releases <code>mutex</code> and reads.' }];
  const vars = h('div', { class: 'row' }), lanes = h('div', { class: 'rw-lanes' }), say = h('div', { class: 'out prose' }), ev = h('div', { class: 'rw-ev' });
  const chipOf = (x) => chip(x, x[0] === 'W' ? 4 : +x.slice(1) - 1);
  const st = stepper(S.length, (i) => {
    const s = S[i];
    put(ev, S.map((x, j) => h('span', { class: 'os-tag' + (j === i ? ' on' : j < i ? ' done' : '') }, x.e)));
    put(vars, kv('rw_mutex', s.rw), kv('mutex', s.mx), kv('read_count', s.rc));
    put(lanes, h('div', { class: 'rw-lane' }, h('small', null, 'using the data'), h('div', { class: 'row tight' }, s.inn.length ? s.inn.map(chipOf) : h('span', { class: 'muted' }, 'nobody'))),
      h('div', { class: 'rw-lane wait' }, h('small', null, 'blocked'), h('div', { class: 'row tight' }, s.w.length ? s.w.map(chipOf) : h('span', { class: 'muted' }, 'nobody'))));
    say.innerHTML = s.t;
  });
  root.append(demoBox('First readers–writers solution, step by step', 'R = reader, W = writer. Watch read_count, rw_mutex and who is blocked.', st.el, ev, vars, lanes, say));
  st.go(0);
};

/* ---------- Chapter 7: write-ahead log recovery ---------- */
DEMOS['log-recover'] = (root) => {
  const LOG = [['start', 'T0'], ['w', 'T0', 'A', 1000, 950], ['w', 'T0', 'B', 2000, 2050], ['commit', 'T0'], ['start', 'T1'], ['w', 'T1', 'C', 700, 600], ['commit', 'T1']];
  const INIT = { A: 1000, B: 2000, C: 700 };
  let crash = 6;
  const logEl = h('ol', { class: 'lr-log' }), out = h('div');
  const rec = (r) => (r[0] === 'start' ? `<${r[1]} starts>` : r[0] === 'commit' ? `<${r[1]} commits>` : `<${r[1]}, ${r[2]}, ${r[3]}, ${r[4]}>`);
  function draw() {
    put(logEl, LOG.map((r, i) => h('li', { class: i < crash ? 'kept' : 'lost' }, h('button', { type: 'button', class: 'lr-rec', onclick: () => { crash = i + 1; draw(); }, title: 'crash after this record' }, h('code', null, rec(r))),
      i === crash - 1 ? h('span', { class: 'lr-crash' }, '⚡ crash') : null)));
    const kept = LOG.slice(0, crash), started = [...new Set(kept.filter((r) => r[0] === 'start').map((r) => r[1]))], done = new Set(kept.filter((r) => r[0] === 'commit').map((r) => r[1]));
    const val = Object.assign({}, INIT), lines = [];
    /* undo first (newest record first), then redo (oldest first) */
    started.filter((t) => !done.has(t)).forEach((t) => { kept.filter((r) => r[0] === 'w' && r[1] === t).reverse().forEach((r) => { val[r[2]] = r[3]; }); lines.push(`<b>undo(${t})</b>: ${t} started but did not commit → restore its old values`); });
    started.filter((t) => done.has(t)).forEach((t) => { kept.filter((r) => r[0] === 'w' && r[1] === t).forEach((r) => { val[r[2]] = r[4]; }); lines.push(`<b>redo(${t})</b>: ${t} committed → write its new values again`); });
    if (!lines.length) lines.push('No transaction had started: nothing to do.');
    put(out, h('div', { class: 'out', html: lines.join('<br>') }), tableEl(['Data item', 'Before the transactions', 'After recovery'], Object.keys(INIT).map((x) => [x, String(INIT[x]), h('b', null, String(val[x]))]), 'tt'));
  }
  root.append(demoBox('Crash and recover', 'T0 moves 50 from A to B; T1 takes 100 from C. Click a log record to make the system crash right after it reaches stable storage.', cols2(logEl, out)));
  draw();
};
function cols2(a, b) { return h('div', { class: 'cols' }, h('div', null, a), h('div', null, b)); }

/* ---------- Chapter 7: conflict serializability with a precedence graph ---------- */
DEMOS['serial-check'] = (root) => {
  const PRE = [['Schedule 1 (serial)', 'R0(A) W0(A) R0(B) W0(B) R1(A) W1(A) R1(B) W1(B)'], ['Schedule 2 (concurrent)', 'R0(A) W0(A) R1(A) W1(A) R0(B) W0(B) R1(B) W1(B)'],
    ['Lost update', 'R0(A) R1(A) W0(A) W1(A)'], ['Three transactions', 'R0(A) W1(A) R2(B) W0(B) R1(B)']];
  const inp = textInput(PRE[1][1], { style: { width: '100%' }, 'aria-label': 'schedule' }), out = h('div');
  function draw() {
    const ops = []; inp.value.replace(/([RW])\s*(\d)\s*\(\s*(\w+)\s*\)/gi, (_, a, t, x) => { ops.push({ a: a.toUpperCase(), t: +t, x }); return ''; });
    if (!ops.length) { put(out, h('p', { class: 'bad' }, 'Write operations like R0(A) W1(B).')); return; }
    const T = [...new Set(ops.map((o) => o.t))].sort(), edges = new Map(), why = [];
    ops.forEach((o, i) => ops.slice(i + 1).forEach((p) => {
      if (o.t !== p.t && o.x === p.x && (o.a === 'W' || p.a === 'W')) { const k = o.t + '>' + p.t; if (!edges.has(k)) { edges.set(k, 1); why.push(`${o.a === 'R' ? 'read' : 'write'}<sub>${o.t}</sub>(${o.x}) before ${p.a === 'R' ? 'read' : 'write'}<sub>${p.t}</sub>(${o.x}) → T<sub>${o.t}</sub> before T<sub>${p.t}</sub>`); } }
    }));
    /* topological sort; a leftover set means a cycle */
    const E = [...edges.keys()].map((k) => k.split('>').map(Number)), indeg = {}, order = [];
    T.forEach((t) => { indeg[t] = 0; }); E.forEach(([, b]) => { indeg[b]++; });
    const q = T.filter((t) => !indeg[t]);
    while (q.length) { const t = q.shift(); order.push(t); E.filter(([a]) => a === t).forEach(([, b]) => { if (!--indeg[b]) q.push(b); }); }
    const ok = order.length === T.length;
    put(out, tableEl(T.map((t) => 'T' + t), ops.map((o) => T.map((t) => (t === o.t ? `${o.a === 'R' ? 'read' : 'write'}(${o.x})` : ''))), 'tt sc-tab'),
      h('div', { class: 'out', html: why.length ? '<b>Conflicts</b> (same item, at least one write):<br>' + why.join('<br>') : 'No conflicting operations.' }),
      h('div', { class: 'verdict ' + (ok ? 'ok' : 'bad'), html: ok ? `Conflict serializable: equivalent to the serial schedule ${order.map((t) => 'T<sub>' + t + '</sub>').join(', ')}.` : 'Not conflict serializable: the precedence graph has a cycle, so no serial order respects every conflict.' }));
  }
  inp.addEventListener('input', draw);
  root.append(demoBox('Is it serializable?', 'Rn(X) = transaction n reads X, Wn(X) = it writes X. Every conflict forces an order; a cycle means no serial schedule fits.',
    h('div', { class: 'row' }, ...PRE.map(([l, v]) => btn(l, () => { inp.value = v; draw(); }))), field('schedule', inp), out));
  draw();
};

/* ---------- Chapter 9: segmentation ---------- */
DEMOS['seg-xlate'] = (root) => {
  const ST = [[219, 600], [2300, 14], [90, 100], [1327, 580], [1952, 96]];
  const sIn = numInput(0, { min: 0, style: { width: '80px' } }), dIn = numInput(430, { min: 0, style: { width: '100px' } }), out = h('div'), tbl = h('div');
  function draw() {
    const s = Math.max(0, +sIn.value | 0), d = Math.max(0, +dIn.value | 0);
    put(tbl, tableEl(['Segment', 'Limit', 'Base'], ST.map(([b, l], i) => [i === s ? h('b', null, String(i)) : String(i), String(l), String(b)]), 'tt sg-tab'));
    tbl.querySelectorAll('tbody tr').forEach((tr, i) => tr.classList.toggle('on', i === s));
    if (s >= ST.length) { put(out, h('div', { class: 'verdict bad' }, `Segment ${s} is beyond the segment-table length (STLR = ${ST.length}): trap.`)); return; }
    const [b, l] = ST[s];
    put(out, h('div', { class: 'out', html: `offset d = ${d} &lt; limit ${l}? ${d < l ? '<b>yes</b>' : '<b>no</b>'}` + (d < l ? `<br>physical address = base + d = ${b} + ${d} = <b>${b + d}</b>` : '') }),
      d < l ? h('div', { class: 'verdict ok' }, `Physical address ${b + d}`) : h('div', { class: 'verdict bad' }, `Offset ${d} is not less than the limit ${l}: trap to the OS (addressing error).`));
  }
  [sIn, dIn].forEach((x) => x.addEventListener('input', draw));
  root.append(demoBox('Translate a segmented address', 'A logical address is <segment, offset>. Try the five addresses below, then your own.',
    h('div', { class: 'row' }, field('segment s', sIn), field('offset d', dIn), ...[[0, 430], [1, 10], [2, 500], [3, 400], [4, 112]].map(([a, b]) => btn(`<${a}, ${b}>`, () => { sIn.value = a; dIn.value = b; draw(); }))), cols2(tbl, out)));
  draw();
};

/* ---------- Chapter 10: equal and proportional frame allocation ---------- */
DEMOS['frame-alloc'] = (root) => {
  const mIn = numInput(62, { min: 1, style: { width: '90px' } }), sIn = textInput('10, 127', { style: { width: '200px' }, 'aria-label': 'process sizes in pages' }), out = h('div');
  function draw() {
    const m = Math.max(1, +mIn.value | 0), s = sIn.value.split(/[^0-9]+/).filter(Boolean).map(Number), S = s.reduce((a, b) => a + b, 0);
    if (!s.length || !S) { put(out, h('p', { class: 'bad' }, 'Enter the size (in pages) of each process.')); return; }
    put(out, tableEl(['Process', 'Size s<sub>i</sub>', 'Equal: m / n', 'Proportional: s<sub>i</sub> / S × m', 'Frames'].map((x) => h('span', { html: x })),
      s.map((x, i) => ['P' + (i + 1), String(x), String(Math.floor(m / s.length)), `${x} / ${S} × ${m} = ${(x / S * m).toFixed(2)}`, h('b', null, String(Math.floor(x / S * m)))]), 'tt'),
      h('p', { class: 'small' }, `S = ${S} pages, m = ${m} frames. Frames are whole numbers, so each share is rounded down; ${m - s.reduce((a, x) => a + Math.floor(x / S * m), 0)} frame(s) stay in the free pool.`));
  }
  [mIn, sIn].forEach((x) => x.addEventListener('input', draw));
  root.append(demoBox('Proportional allocation', 'Each process gets frames in proportion to its size: a_i = s_i / S × m.', h('div', { class: 'row' }, field('frames m', mIn), field('process sizes (pages)', sIn)), out));
  draw();
};

/* ---------- Chapter 10: the working-set window ---------- */
DEMOS['working-set'] = (root) => {
  const REF = [2, 6, 1, 5, 7, 7, 7, 7, 5, 1, 6, 2, 3, 4, 1, 2, 3, 4, 4, 4, 3, 4, 3, 4, 4, 4, 1, 3, 2, 3, 4, 4, 4, 3, 4, 4, 4];
  let t = 10, D = 10;
  const strip = h('div', { class: 'ws-strip' }), out = h('div'), tl = h('b');
  const tIn = h('input', { type: 'range', min: 1, max: REF.length, value: t, 'aria-label': 'time t', oninput: () => { t = +tIn.value; draw(); } });
  const dSeg = seg([5, 10, 15].map((v) => ({ v, l: 'Δ = ' + v })), D, (v) => { D = v; draw(); });
  function draw() {
    tl.textContent = String(t);
    const lo = Math.max(0, t - D), win = REF.slice(lo, t), ws = [...new Set(win)].sort((a, b) => a - b);
    put(strip, REF.map((p, i) => h('button', { type: 'button', class: 'ws-ref' + (i >= lo && i < t ? ' in' : '') + (i === t - 1 ? ' now' : ''), onclick: () => { t = i + 1; tIn.value = t; draw(); } }, String(p))));
    put(out, h('div', { class: 'out', html: `window = the last ${D} references, numbers ${lo + 1}–${t}: ${win.join(' ')}<br>WS(t<sub>${t}</sub>) = { ${ws.join(', ')} } &nbsp; → &nbsp; WSS = <b>${ws.length}</b> frames` }),
      h('p', { class: 'small' }, t === 10 && D === 10 ? 'This is t₁ of the slide: WS = {1, 2, 5, 6, 7}.' : t === 26 && D === 10 ? 'This is t₂ of the slide: WS = {3, 4}. The process has moved to a new locality.' : 'Try t = 10 and t = 26 with Δ = 10.'));
  }
  root.append(demoBox('Working-set window', 'Click a reference (or drag the slider) to move the time t. The working set is every page used in the last Δ references.',
    h('div', { class: 'row' }, dSeg.el, h('label', { class: 'fld' }, 't = ', tl, tIn), btn('t₁ = 10', () => { t = 10; tIn.value = t; draw(); }), btn('t₂ = 26', () => { t = 26; tIn.value = t; draw(); })), strip, out));
  draw();
};

/* ---------- Chapter 10: buddy system ---------- */
DEMOS['buddy'] = (root) => {
  const TOTAL = 256;
  let blocks, nid, log;
  const bar = h('div', { class: 'bd-bar' }), list = h('div', { class: 'row' }), out = h('div', { class: 'out prose' });
  const size = numInput(21, { min: 1, max: 256, style: { width: '90px' } });
  function reset() { blocks = [{ s: 0, n: TOTAL, used: null }]; nid = 1; log = ['One free segment of 256 KB.']; draw(); }
  function alloc() {
    const want = Math.max(1, +size.value | 0); let need = 1; while (need < want) need *= 2;
    if (need > TOTAL) { log = [`${want} KB is larger than the whole segment.`]; draw(); return; }
    let b = blocks.filter((x) => !x.used && x.n >= need).sort((a, c) => a.n - c.n || a.s - c.s)[0];
    if (!b) { log = [`No free block of ${need} KB or more: the request for ${want} KB fails.`]; draw(); return; }
    const lines = [`Request ${want} KB → round up to the next power of 2: <b>${need} KB</b>.`];
    while (b.n > need) {
      const half = b.n / 2, i = blocks.indexOf(b), L = { s: b.s, n: half, used: null }, R = { s: b.s + half, n: half, used: null };
      blocks.splice(i, 1, L, R); lines.push(`Split ${b.n} KB into two ${half} KB buddies.`); b = L;
    }
    b.used = 'P' + nid++; b.req = want; lines.push(`Give the ${need} KB block at ${b.s} KB to ${b.used} (internal fragmentation ${need - want} KB).`);
    log = lines; draw();
  }
  function free(b) {
    b.used = null; const lines = [`Free ${b.n} KB at ${b.s} KB.`];
    for (;;) {
      const bud = blocks.find((x) => x.n === b.n && x.s === (b.s ^ b.n));
      if (!bud || bud.used || b.n >= TOTAL) break;
      const m = { s: Math.min(b.s, bud.s), n: b.n * 2, used: null };
      blocks = blocks.filter((x) => x !== b && x !== bud); blocks.push(m); blocks.sort((x, y) => x.s - y.s);
      lines.push(`Its buddy at ${bud.s} KB is free too: coalesce into ${m.n} KB.`); b = m;
    }
    log = lines; draw();
  }
  function draw() {
    put(bar, blocks.map((b) => h('div', { class: 'bd-blk' + (b.used ? ' used ' + pc(+b.used.slice(1) - 1) : ''), style: { left: (b.s / TOTAL * 100) + '%', width: (b.n / TOTAL * 100) + '%' } },
      h('b', null, b.used || 'free'), h('small', null, b.n + ' KB'))));
    put(list, blocks.filter((b) => b.used).map((b) => btn(`Free ${b.used} (${b.n} KB)`, () => free(b))));
    out.innerHTML = log.join('<br>');
  }
  root.append(demoBox('Buddy system', 'A 256 KB segment of physical pages. Requests are rounded up to a power of 2; freed buddies merge back together.',
    h('div', { class: 'row' }, field('request (KB)', size), btn('Allocate', alloc, 'pri'), btn('Reset', reset)), bar, list, out));
  reset();
};
