/* ===================== games-os.js : play-first games, one per chapter (needs core.js, demos-mid.js, demos-final.js) =====================
   Each game is a DEMOS[id] on its own "Play: …" slide, just before the slide that explains the idea behind it.
   games.html opens the same games in full screen. Keys used by a game are handled only while the game has
   focus, and stopped there so the slide keys still work elsewhere. Best scores are kept in localStorage
   under 'os-game-best-<id>'. */

/* ---------- shared helpers ---------- */
function put(el, ...kids) { clear(el); kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c); }); return el; }
const kv = (label, val, cls) => h('div', { class: 'kv' + (cls ? ' ' + cls : '') }, h('small', null, label), h('b', null, String(val)));
const gmWin = (title, ...rest) => h('div', { class: 'gm-win' }, h('b', null, title), ' ', ...rest);
const gmLose = (title, ...rest) => h('div', { class: 'gm-win lose' }, h('b', null, title), ' ', ...rest);
const hearts = (n, max) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, max - n));
function gmKeys(el, map) {
  el.setAttribute('tabindex', '0');
  el.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.key !== 'Enter') return;
    const f = map[e.key]; if (f) { e.preventDefault(); e.stopPropagation(); f(e); }
  });
}
function gmBest(id, score, lower) {
  const k = 'os-game-best-' + id, old = lsGet(k);
  const better = old == null || (lower ? score < +old : score > +old);
  if (better) lsSet(k, String(score));
  return { best: better ? score : +old, isNew: better && old != null, first: old == null };
}
const gmShown = (el) => !!el.offsetParent || !!(document.fullscreenElement || document.webkitFullscreenElement);
/* a countdown that only runs while the game is on screen */
function gmClock(el, secs, onTick, onEnd) {
  let left = secs, id = null;
  return {
    start() { this.stop(); left = secs; id = setInterval(() => { if (!gmShown(el)) return; left = Math.max(0, left - 0.1); onTick(left / secs, left); if (left <= 0) { this.stop(); onEnd(); } }, 100); },
    stop() { if (id) clearInterval(id); id = null; },
    left: () => left
  };
}

/* ---------- a timed quick-fire round: one card at a time, answer tiles with number keys ---------- */
/* cfg: {id, title, sub, make() -> [{t, o:[labels], a, w, tag}], per (seconds), lives, foot} */
function rushGame(root, cfg) {
  let items, k, score, streak, lives, state = 'menu', clock = null, answered = false;
  const stats = h('div', { class: 'row tight' }), stage = h('div', { class: 'rush-stage' }), foot = h('p', { class: 'small' });
  const bar = h('i'), timer = h('div', { class: 'rush-timer' }, bar);
  function paintStats() {
    put(stats, kv('round', items ? `${Math.min(k + 1, items.length)}/${items.length}` : '–'), kv('score', score || 0), kv('streak', streak || 0), kv('lives', hearts(lives == null ? cfg.lives : lives, cfg.lives), 'bad'));
  }
  function menu() {
    state = 'menu'; if (clock) clock.stop();
    const b = lsGet('os-game-best-' + cfg.id);
    put(stage, h('div', { class: 'rush-menu' }, h('p', { class: 'rush-intro' }, cfg.intro), btn('▶ Start', start, 'pri big'), b != null ? h('p', { class: 'small' }, `Your best: ${b}`) : null));
    put(foot, cfg.foot || ''); paintStats();
  }
  function start() { items = cfg.make(); k = 0; score = 0; streak = 0; lives = cfg.lives; show(); box.focus(); }
  function show() {
    state = 'play'; answered = false;
    const it = items[k];
    const tiles = it.o.map((o, i) => h('button', { type: 'button', class: 'rush-tile t' + i, onclick: () => answer(i) }, h('span', { class: 'rush-key' }, String(i + 1)), h('span', { class: 'rush-l', html: o })));
    put(stage, timer, h('div', { class: 'rush-card' }, cfg.ask ? h('p', { class: 'rush-ask' }, cfg.ask) : null, h('p', { class: 'rush-q', html: it.t })), h('div', { class: 'rush-tiles n' + it.o.length }, tiles), h('div', { class: 'rush-why' }));
    put(foot, 'Click an answer or press its number key.');
    paintStats();
    clock = gmClock(box, cfg.per, (f) => { bar.style.width = (f * 100) + '%'; bar.className = f < 0.3 ? 'low' : ''; }, () => answer(-1));
    bar.style.width = '100%'; clock.start();
  }
  function answer(i) {
    if (state !== 'play' || answered) return;
    answered = true; const it = items[k], ok = i === it.a, left = clock ? clock.left() : 0; if (clock) clock.stop();
    const tiles = stage.querySelectorAll('.rush-tile');
    tiles.forEach((t, j) => { t.disabled = true; if (j === it.a) t.classList.add('right'); else if (j === i) t.classList.add('wrong'); });
    if (ok) { streak++; score += 10 + Math.round(left) + (streak >= 3 ? 5 : 0); } else { streak = 0; lives--; }
    const why = stage.querySelector('.rush-why');
    put(why, h('b', { class: ok ? 'ok' : 'bad' }, ok ? (streak >= 3 ? `Correct! ${streak} in a row (+5)` : 'Correct!') : i < 0 ? 'Time is up.' : 'Not quite.'), h('div', { class: 'rush-expl', html: (it.tag ? `<b>${it.tag}</b> · ` : '') + (it.w || '') }));
    paintStats();
    const nx = btn(lives <= 0 || k + 1 >= items.length ? 'See the result ▶' : 'Next ▶', next, 'pri');
    why.append(h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '8px' } }, nx));
    put(foot, 'Press Enter for the next one.');
    nx.focus({ preventScroll: true });
  }
  function next() {
    if (state !== 'play' || !answered) return;
    k++;
    if (lives <= 0 || k >= items.length) return end();
    show();
  }
  function end() {
    state = 'end'; if (clock) clock.stop();
    const r = gmBest(cfg.id, score), right = items.slice(0, k).length;
    put(stage, h('div', { class: 'rush-menu' }, lives > 0 ? gmWin(`Round over: ${score} points.`, r.isNew ? 'A new best score!' : `Best: ${r.best}.`) : gmLose(`Out of lives after ${right} questions: ${score} points.`, `Best: ${r.best}.`),
      cfg.after ? h('p', { class: 'small', html: cfg.after }) : null, btn('▶ Play again', start, 'pri big')));
    put(foot, 'Every round picks new questions.'); paintStats();
  }
  const box = demoBox(cfg.title, cfg.sub, h('div', { class: 'row' }, btn('Start again', start)), stats, stage, foot);
  gmKeys(box, { 1: () => answer(0), 2: () => answer(1), 3: () => answer(2), 4: () => answer(3), Enter: () => (state === 'play' ? next() : start()) });
  root.append(box);
  menu();
  box.gmState = () => ({});
}

/* ================= Chapter 1: Kernel or User? ================= */
const PRIV_ITEMS = [
  ['Set the value of the timer', 1, 'If a program could set the timer, it could keep the CPU forever.'],
  ['Read the clock', 0, 'Reading the time cannot hurt anyone else.'],
  ['Clear memory', 1, 'Clearing memory could wipe out the OS or another process.'],
  ['Issue a trap instruction (make a system call)', 0, 'This is how a program asks the kernel for help. The trap itself switches the mode bit to kernel.'],
  ['Turn off interrupts', 1, 'With interrupts off, the OS might never get the CPU back.'],
  ['Modify entries in the device-status table', 1, 'The table belongs to the kernel’s I/O system.'],
  ['Switch from user mode to kernel mode', 1, 'Only a trap or an interrupt may do it; a direct switch would bypass all protection.'],
  ['Access an I/O device directly', 1, 'All I/O instructions are privileged; programs ask the OS with a system call.'],
  ['Add two numbers in registers', 0, 'Ordinary arithmetic runs in user mode.'],
  ['Load the base and limit registers', 1, 'They decide which memory a process may touch, so only the OS may set them.'],
  ['Call <code>printf()</code>', 0, '<code>printf()</code> is library code in user mode; it later makes the <code>write()</code> system call.'],
  ['Halt the CPU', 1, 'Stopping the machine is the operating system’s decision.'],
  ['Change a page-table entry', 1, 'Page tables map memory, so they are kernel data.'],
  ['Write to an array in your own program', 0, 'Your own memory is yours to use.'],
  ['Call <code>fork()</code>', 0, 'Calling it is fine: the trap switches to kernel mode and the kernel does the work.'],
  ['Run an infinite loop', 0, 'Allowed: the timer interrupt still takes the CPU back.'],
  ['Disable the timer', 1, 'Without the timer the OS cannot take the CPU back from a looping program.'],
  ['Send a command to the disk controller', 1, 'Device controllers are driven by the kernel’s device drivers.'],
  ['Jump to a function in your own program', 0, 'An ordinary call or jump is a user-mode instruction.'],
  ['Return from a system call to the user program', 1, 'The return-from-trap instruction sets the mode bit back to user, so it is itself privileged.']
];
DEMOS['g-mode'] = (root) => rushGame(root, {
  id: 'g-mode', title: 'Kernel or User?', sub: 'You are the CPU’s mode bit. For each instruction, decide: may a user program run it, or only the kernel?',
  intro: 'Ten instructions, six seconds each, three lives. Answer fast for bonus points.',
  ask: 'Who may run this instruction?', per: 6, lives: 3,
  make: () => shuffle(PRIV_ITEMS).slice(0, 10).map(([t, a, w]) => ({ t, o: ['User mode is fine', 'Kernel mode only'], a, w, tag: a ? 'Privileged' : 'Not privileged' })),
  foot: 'Privileged instructions run only in kernel mode (mode bit 0).',
  after: 'The rule of thumb: anything that could harm another process or take control away from the OS is privileged.'
});

/* ================= Chapter 2: Syscall Rush ================= */
const SYSCALLS = [
  ['fork()', 'Create a new child process', 'Process control'], ['exec()', 'Replace this program with <code>ls</code>, in the same process', 'Process control'],
  ['wait()', 'Wait until my child process finishes', 'Process control'], ['exit()', 'End my process and return a status', 'Process control'],
  ['open()', 'Get a file descriptor for <code>notes.txt</code>', 'File management'], ['read()', 'Read 100 bytes from an open file', 'File management'],
  ['write()', 'Put a line of text on the terminal (file descriptor 1)', 'File management'], ['close()', 'Give back a file descriptor I no longer need', 'File management'],
  ['ioctl()', 'Send a device-specific command to a device', 'Device management'], ['getpid()', 'Find out my own process id', 'Information maintenance'],
  ['alarm()', 'Ask for a signal after 5 seconds', 'Information maintenance'], ['sleep()', 'Pause my process for 2 seconds', 'Information maintenance'],
  ['pipe()', 'Create a one-way channel from parent to child', 'Communications'], ['shm_open()', 'Create a POSIX shared-memory object', 'Communications'],
  ['mmap()', 'Map a file or shared object into my address space', 'Communications'], ['chmod()', 'Make a file readable by everyone', 'Protection'],
  ['umask()', 'Set the default permissions for new files', 'Protection'], ['chown()', 'Change the owner of a file', 'Protection'],
  ['kill()', 'Send a signal to another process', 'Process control']
];
DEMOS['g-syscall'] = (root) => rushGame(root, {
  id: 'g-syscall', title: 'Syscall Rush', sub: 'Programs are calling the kernel. Pick the system call that does each job before the clock runs out.',
  intro: 'Ten requests, eight seconds each, three lives.', ask: 'Which system call does this?', per: 8, lives: 3,
  make: () => shuffle(SYSCALLS).slice(0, 10).map(([c, job, type]) => {
    const o = shuffle([c].concat(shuffle(SYSCALLS.filter((x) => x[0] !== c)).slice(0, 3).map((x) => x[0])));
    return { t: job, o: o.map((x) => `<code>${x}</code>`), a: o.indexOf(c), tag: type, w: `<code>${c}</code>` };
  }),
  foot: 'Each answer also shows the type of system call.',
  after: 'The six types: process control, file management, device management, information maintenance, communications and protection.'
});

/* ================= Chapter 3: Process Juggler ================= */
DEMOS['g-states'] = (root) => {
  const ST = ['new', 'ready', 'running', 'waiting', 'terminated'], NAME = { new: 'New', ready: 'Ready', running: 'Running', waiting: 'Waiting', terminated: 'Terminated' };
  const WHY = { 'none>new': 'A new process starts in the <b>new</b> state.', 'new>ready': '<b>admitted</b>: new → ready.', 'ready>running': '<b>scheduler dispatch</b>: ready → running.',
    'running>ready': '<b>interrupt</b>: running → ready. It is not waiting for anything, just for the CPU again.', 'running>waiting': '<b>I/O or event wait</b>: running → waiting.',
    'waiting>ready': '<b>I/O or event completion</b>: waiting → ready. It goes to the ready queue, not straight to the CPU.', 'running>terminated': '<b>exit</b>: running → terminated.' };
  const WAIT = [['asks to read a block from the disk', 'The disk finishes reading for <b>{p}</b>.'], ['calls <code>wait()</code> for its child', 'The child of <b>{p}</b> exits.'], ['waits for a key press', 'A key is pressed for <b>{p}</b>.'],
    ['sends a request to the printer and waits', 'The printer is done for <b>{p}</b>.']];
  const N = 12, LIVES = 3;
  let ps, ev, k, score, lives, state, reason, clock;
  const stats = h('div', { class: 'row tight' }), card = h('div', { class: 'js-card' }), board = h('div', { class: 'js-board' }), foot = h('p', { class: 'small' });
  const bar = h('i'), timer = h('div', { class: 'rush-timer' }, bar);
  function paintStats() { put(stats, kv('event', ev ? `${Math.min(k + 1, N)}/${N}` : '–'), kv('score', score || 0), kv('lives', hearts(lives == null ? LIVES : lives, LIVES), 'bad')); }
  function makeEvent() {
    const by = (s) => Object.keys(ps).filter((p) => ps[p] === s), run = by('running')[0], c = [];
    const unborn = Object.keys(ps).filter((p) => ps[p] === 'none');
    if (unborn.length && Object.keys(ps).length - unborn.length < 4) c.push([unborn[0], 'new', `A new process <b>${unborn[0]}</b> is created with <code>fork()</code>.`, 3]);
    by('new').forEach((p) => c.push([p, 'ready', `The OS admits <b>${p}</b> into the ready queue.`, 3]));
    if (!run) by('ready').forEach((p) => c.push([p, 'running', `The CPU is free. The scheduler dispatches <b>${p}</b>.`, 4]));
    if (run) {
      const w = pick(WAIT);
      c.push([run, 'waiting', `<b>${run}</b> ${w[0]}.`, 3, w[1]]);
      c.push([run, 'ready', `A timer interrupt arrives while <b>${run}</b> is running.`, 3]);
      if (score > 10) c.push([run, 'terminated', `<b>${run}</b> calls <code>exit()</code>.`, 1]);
    }
    by('waiting').forEach((p) => c.push([p, 'ready', (reason[p] || 'The I/O finishes for <b>{p}</b>.').replace('{p}', p), 2]));
    const tot = c.reduce((a, x) => a + x[3], 0); let r = Math.random() * tot;
    for (const x of c) { r -= x[3]; if (r <= 0) return x; }
    return c[0];
  }
  function reset() {
    ps = { P1: 'ready', P2: 'running', P3: 'waiting', P4: 'new', P5: 'none', P6: 'none' }; reason = { P3: 'The disk finishes reading for <b>{p}</b>.' };
    k = 0; score = 0; lives = LIVES; state = 'play'; ev = makeEvent(); paint(); if (clock) clock.start(); bar.style.width = '100%';
  }
  function paint() {
    put(board, ST.map((s) => h('button', { type: 'button', class: 'js-col s-' + s, onclick: () => choose(s), disabled: state !== 'play' },
      h('span', { class: 'js-name' }, NAME[s]), h('span', { class: 'js-chips' }, Object.keys(ps).filter((p) => ps[p] === s).map((p) => chip(p, +p.slice(1) - 1, ev && p === ev[0] && state === 'play' ? 'hot' : ''))))));
    if (state === 'play') put(card, timer, h('p', { class: 'rush-ask' }, `Where does ${ev[0]} go now?`), h('p', { class: 'rush-q', html: ev[2] }));
    paintStats();
  }
  function choose(s) {
    if (state !== 'play') return;
    const [p, to] = ev, from = ps[p], ok = s === to; clock.stop();
    if (ok) score += 10 + Math.round(clock.left()); else lives--;
    if (to === 'waiting') reason[p] = ev[4];
    ps[p] = to;
    if (to === 'terminated') setTimeout(() => { if (ps[p] === 'terminated') { delete ps[p]; paint(); } }, 1500);
    state = 'shown'; paint();
    put(card, h('p', { class: 'rush-q', html: ev[2] }), h('div', { class: 'rush-why' }, h('b', { class: ok ? 'ok' : 'bad' }, ok ? 'Correct!' : s ? `Not ${NAME[s]}.` : 'Time is up.'), h('div', { class: 'rush-expl', html: `${p}: ${WHY[from + '>' + to]}` }),
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '8px' } }, btn(lives <= 0 || k + 1 >= N ? 'See the result ▶' : 'Next event ▶', next, 'pri'))));
    put(foot, 'Press Enter for the next event.');
  }
  function next() {
    if (state !== 'shown') return;
    k++;
    if (lives <= 0 || k >= N) {
      state = 'end'; const r = gmBest('g-states', score); paint();
      put(card, lives > 0 ? gmWin(`All ${N} events handled: ${score} points.`, r.isNew ? 'A new best!' : `Best: ${r.best}.`) : gmLose(`Out of lives: ${score} points.`, `Best: ${r.best}.`),
        h('p', { class: 'small' }, 'Remember the two traps: an interrupted process goes back to ready, and a finished I/O sends a process to ready, not straight to running.'), h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('▶ Play again', reset, 'pri big')));
      return;
    }
    if (Object.keys(ps).filter((q) => ps[q] === 'none').length === 0 && Object.keys(ps).length < 6) ps['P' + (Math.max(...Object.keys(ps).map((q) => +q.slice(1))) + 1)] = 'none';
    ev = makeEvent(); state = 'play'; paint(); bar.style.width = '100%'; clock.start(); put(foot, 'Click the state the process moves to, or press 1–5.');
  }
  const box = demoBox('Process Juggler', 'You are the operating system. Each event moves one process to a new state: click where it goes.', h('div', { class: 'row' }, btn('Start again', reset)), stats, card, board, foot);
  clock = gmClock(box, 9, (f) => { bar.style.width = (f * 100) + '%'; bar.className = f < 0.3 ? 'low' : ''; }, () => choose(null));
  gmKeys(box, { 1: () => choose('new'), 2: () => choose('ready'), 3: () => choose('running'), 4: () => choose('waiting'), 5: () => choose('terminated'), Enter: () => (state === 'end' ? reset() : next()) });
  root.append(box);
  state = 'menu'; ps = { P1: 'ready', P2: 'running', P3: 'waiting', P4: 'new' }; k = 0; ev = null; paint();
  put(card, h('div', { class: 'rush-menu' }, h('p', { class: 'rush-intro' }, `${N} events, nine seconds each, three lives.`), btn('▶ Start', () => { reset(); box.focus(); }, 'pri big')));
  put(foot, 'Click the state the process moves to, or press 1–5.');
  box.gmState = () => ({});
};

/* ================= Chapter 4: Speedup Sniper (Amdahl's law) ================= */
DEMOS['g-amdahl'] = (root) => {
  const ROUNDS = 6;
  let rounds, k, score, guess, state;
  const stats = h('div', { class: 'row tight' }), pic = h('div', { class: 'am-pic' }), q = h('div', { class: 'am-q' }), out = h('div', { class: 'am-out' }), foot = h('p', { class: 'small' });
  const slider = h('input', { type: 'range', min: '1', max: '20', step: '0.1', value: '1', class: 'am-range', 'aria-label': 'your guess for the speedup', oninput: () => { guess = +slider.value; paintGuess(); } });
  const gv = h('b', { class: 'am-guess' });
  const sp = (S, N) => (N === Infinity ? 1 / S : 1 / (S + (1 - S) / N));
  function make() {
    const S = [0.05, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5], Ns = [2, 4, 8, 16, 64];
    const r = range(ROUNDS - 1).map(() => ({ S: pick(S), N: pick(Ns) }));
    r.push({ S: pick([0.05, 0.1, 0.2, 0.25]), N: Infinity });
    return r;
  }
  function paintStats() { put(stats, kv('round', `${Math.min(k + 1, ROUNDS)}/${ROUNDS}`), kv('score', score)); }
  function paintGuess() { gv.textContent = guess.toFixed(1) + '×'; }
  function lanes(S, N) {
    const n = N === Infinity ? 12 : Math.min(N, 16), W = 600, ser = S * W, par = (1 - S) * W;
    const one = h('div', { class: 'am-row' }, h('span', { class: 'am-lab' }, '1 core'), h('div', { class: 'am-track' }, h('i', { class: 'am-s', style: { width: (S * 100) + '%' } }), h('i', { class: 'am-p', style: { width: ((1 - S) * 100) + '%' } })));
    const many = h('div', { class: 'am-row' }, h('span', { class: 'am-lab' }, N === Infinity ? '∞ cores' : N + ' cores'),
      h('div', { class: 'am-track' }, h('i', { class: 'am-s', style: { width: (S * 100) + '%' } }), h('span', { class: 'am-stack', style: { width: (N === Infinity ? 1 : (1 - S) / N * 100) + '%' } }, range(n).map(() => h('i', { class: 'am-p' })))));
    return h('div', null, one, many, h('p', { class: 'small am-legend' }, h('i', { class: 'am-s' }), ` serial part ${Math.round(S * 100)}%   `, h('i', { class: 'am-p' }), ` parallel part ${Math.round((1 - S) * 100)}%`));
  }
  function show() {
    state = 'play'; const r = rounds[k]; guess = 1; slider.value = '1'; slider.max = String(Math.ceil(Math.min(sp(r.S, r.N) * 1.8 + 2, 25))); paintGuess(); slider.disabled = false;
    put(pic, lanes(r.S, r.N));
    put(q, h('p', { class: 'rush-q', html: `${Math.round(r.S * 100)}% of the program is serial. How much faster can it run on <b>${r.N === Infinity ? 'as many cores as you like' : r.N + ' cores'}</b>?` }),
      h('div', { class: 'am-pick' }, slider, gv, btn('Lock it in', lock, 'pri')));
    put(out); paintStats(); put(foot, 'Drag the slider (or use ← →), then lock in your guess with Enter.');
  }
  function lock() {
    if (state !== 'play') return;
    state = 'shown'; slider.disabled = true; const r = rounds[k], t = sp(r.S, r.N), err = Math.abs(guess - t) / t, pts = Math.max(0, Math.round(100 - 200 * err));
    score += pts; paintStats();
    const f = r.N === Infinity ? `limit = 1 / S = 1 / ${r.S} = <b>${t.toFixed(2)}</b>` : `speedup ≤ 1 / (S + (1 − S) / N) = 1 / (${r.S} + ${+(1 - r.S).toFixed(2)} / ${r.N}) = <b>${t.toFixed(2)}</b>`;
    put(out, h('div', { class: 'rush-why' }, h('b', { class: pts >= 80 ? 'ok' : pts >= 40 ? '' : 'bad' }, pts >= 90 ? `Bullseye! +${pts}` : `+${pts} points`), h('div', { class: 'rush-expl', html: `You said ${guess.toFixed(1)}×. ${f}.` }),
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '8px' } }, btn(k + 1 >= ROUNDS ? 'See the result ▶' : 'Next round ▶', next, 'pri'))));
    put(foot, 'Press Enter for the next round.');
  }
  function next() {
    if (state !== 'shown') return;
    k++;
    if (k >= ROUNDS) {
      state = 'end'; const r = gmBest('g-amdahl', score);
      put(q, gmWin(`${score} of ${ROUNDS * 100} points.`, r.isNew ? 'A new best!' : `Best: ${r.best}.`), h('p', { class: 'small', html: 'The serial part sets the ceiling: with S = 25% you can never go faster than 4×, however many cores you buy.' }),
        h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('▶ Play again', reset, 'pri big')));
      put(out); put(pic); return;
    }
    show();
  }
  function reset() { rounds = make(); k = 0; score = 0; show(); box.focus(); }
  const box = demoBox('Speedup Sniper', 'Guess how much faster a program runs on more cores. The closer your guess, the more points.', h('div', { class: 'row' }, btn('Start again', reset)), stats, q, pic, out, foot);
  gmKeys(box, { ArrowLeft: () => { if (state === 'play') { guess = Math.max(1, +(guess - 0.1).toFixed(1)); slider.value = guess; paintGuess(); } }, ArrowRight: () => { if (state === 'play') { guess = Math.min(+slider.max, +(guess + 0.1).toFixed(1)); slider.value = guess; paintGuess(); } },
    Enter: () => (state === 'play' ? lock() : state === 'shown' ? next() : reset()) });
  root.append(box);
  rounds = make(); k = 0; score = 0; state = 'menu'; paintStats();
  put(q, h('div', { class: 'rush-menu' }, h('p', { class: 'rush-intro' }, `${ROUNDS} rounds. Up to 100 points each.`), btn('▶ Start', reset, 'pri big')));
  box.gmState = () => ({});
};

/* ================= Chapter 5: Be the Scheduler ================= */
DEMOS['g-sched'] = (root) => {
  let procs, ids, t, done, segs, mode = 'stagger', state, anim = null;
  const stats = h('div', { class: 'row tight' }), queue = h('div', { class: 'bs-queue' }), gantt = h('div', { class: 'bs-gantt' }), out = h('div'), foot = h('p', { class: 'small' });
  function make() {
    const n = 5, ps = [];
    for (let i = 0; i < n; i++) ps.push({ id: 'P' + (i + 1), at: mode === 'zero' ? 0 : i === 0 ? 0 : rnd(10), bt: 1 + rnd(9) });
    ps.sort((a, b) => a.at - b.at); ps.forEach((p, i) => { p.id = 'P' + (i + 1); });
    return ps;
  }
  const avgWT = (order) => {   /* run the given order non-preemptively, waiting for arrivals when idle */
    let tt = 0, sum = 0;
    order.forEach((p) => { tt = Math.max(tt, p.at); sum += tt - p.at; tt += p.bt; });
    return sum / order.length;
  };
  function bestWT() {   /* every order a non-preemptive scheduler could produce (it never idles while a process is ready) */
    let best = Infinity;
    (function go(left, tt, sum) {
      if (!left.length) { best = Math.min(best, sum); return; }
      let ready = left.filter((p) => p.at <= tt);
      if (!ready.length) { const nx = Math.min(...left.map((p) => p.at)); ready = left.filter((p) => p.at <= nx); tt = nx; }
      ready.forEach((p) => go(left.filter((x) => x !== p), tt + p.bt, sum + (tt - p.at)));
    })(procs, 0, 0);
    return best / procs.length;
  }
  function reset() {
    if (anim) clearInterval(anim); anim = null;
    procs = make(); ids = procs.map((p) => p.id); t = 0; done = []; segs = []; state = 'play'; advanceIdle(); paint();
  }
  function advanceIdle() {
    const left = procs.filter((p) => !done.includes(p));
    if (left.length && !left.some((p) => p.at <= t)) { const nx = Math.min(...left.map((p) => p.at)); segs.push({ id: null, s: t, e: nx }); t = nx; }
  }
  function run(p) {
    if (state !== 'play' || anim || p.at > t || done.includes(p)) return;
    const s = t, e = t + p.bt; let x = s + 1; segs.push({ id: p.id, s, e: x }); t = x; done.push(p); state = 'busy';
    anim = setInterval(() => { if (x >= e) { clearInterval(anim); anim = null; state = 'play'; advanceIdle(); if (done.length === procs.length) finish(); else paint(); return; } x++; segs[segs.length - 1].e = x; t = x; paint(); }, 110);
    paint();
  }
  function paint() {
    const ready = procs.filter((p) => !done.includes(p) && p.at <= t), later = procs.filter((p) => !done.includes(p) && p.at > t);
    put(queue, h('div', { class: 'bs-lane' }, h('span', { class: 'bs-lab' }, `Ready queue at t = ${Math.round(t)}`), h('div', { class: 'bs-cards' },
      ready.length ? ready.map((p) => h('button', { type: 'button', class: 'bs-card ' + pc(ids.indexOf(p.id)), onclick: () => run(p), disabled: state !== 'play' }, h('b', null, p.id), h('span', null, `burst ${p.bt}`), h('small', null, `arrived ${p.at}`)))
        : h('span', { class: 'small' }, state === 'busy' ? 'The CPU is busy…' : '—'))),
      later.length ? h('div', { class: 'bs-lane later' }, h('span', { class: 'bs-lab' }, 'Not arrived yet'), h('div', { class: 'bs-cards' }, later.map((p) => h('span', { class: 'bs-card dim' }, h('b', null, p.id), h('span', null, `burst ${p.bt}`), h('small', null, `arrives at ${p.at}`))))) : null);
    put(gantt, segs.length ? ganttEl(segs, ids) : h('p', { class: 'small' }, 'The Gantt chart grows here as you run processes.'));
    put(stats, kv('time', Math.round(t)), kv('finished', `${done.length}/${procs.length}`));
  }
  function finish() {
    state = 'end'; paint();
    const mine = avgWT(done), fc = schedule(procs, 'fcfs'), sj = schedule(procs, 'sjf'), best = bestWT();
    const av = (r) => ids.reduce((a, id) => a + r.res[id].wt, 0) / ids.length, f2 = (x) => +x.toFixed(2);
    const stars = mine <= best + 1e-9 ? 3 : mine <= av(sj) + 1e-9 ? 2 : 1;
    const r = gmBest('g-sched-' + mode, f2(mine), true);
    put(out, h('div', { class: 'bs-score' }, h('span', { class: 'bs-stars', 'aria-label': `${stars} of 3 stars` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
      tableEl(['Schedule', 'Average waiting time'], [[h('b', null, 'Yours'), h('b', null, String(f2(mine)))], ['FCFS', String(f2(av(fc)))], ['SJF (non-preemptive)', String(f2(av(sj)))], ['Best possible', String(f2(best))]], 'tt bs-tab')),
      stars === 3 ? gmWin('Perfect scheduling!', 'Nobody could have done better with these processes.') : h('p', { class: 'small' }, stars === 2 ? 'As good as SJF. Could you have done even better?' : 'Tip: running a short job first makes everyone behind it wait less.'),
      h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('▶ New processes', reset, 'pri')));
    put(foot, r.isNew ? `A new best for this mode: ${r.best}.` : `Your best in this mode: ${r.best}.`);
  }
  const modeSeg = seg([{ v: 'stagger', l: 'Arrivals spread out' }, { v: 'zero', l: 'All arrive at 0' }], mode, (v) => { mode = v; reset(); });
  const box = demoBox('Be the Scheduler', 'The CPU is free. Pick which ready process runs next; each one runs to the end of its burst. Keep the average waiting time low.',
    h('div', { class: 'row' }, modeSeg.el, btn('New processes', reset)), stats, queue, gantt, out, foot);
  gmKeys(box, { 1: () => clickN(0), 2: () => clickN(1), 3: () => clickN(2), 4: () => clickN(3), 5: () => clickN(4) });
  function clickN(i) { const b = queue.querySelectorAll('button.bs-card')[i]; if (b) b.click(); }
  root.append(box);
  reset(); put(foot, 'Click a process in the ready queue (or press 1–5). Waiting time = start − arrival.');
  box.gmState = () => ({});
};

/* ================= Chapter 6: Race the Counter ================= */
DEMOS['g-race'] = (root) => {
  const INC = [{ op: 'load', t: 'r = counter;' }, { op: 'add', t: 'r = r + 1;' }, { op: 'store', t: 'counter = r;' }];
  const LOCKED = [{ op: 'lock', t: 'lock(&m);' }, ...INC, { op: 'unlock', t: 'unlock(&m);' }];
  const LEVELS = [
    { name: 'Warm-up', goal: 2, prog: INC, loops: 1, text: 'Each thread runs <code>counter++</code> once. Finish with <b>counter = 2</b>.' },
    { name: 'Lose an update', goal: 1, prog: INC, loops: 1, text: 'Same code. Now make the program go wrong: finish with <b>counter = 1</b>.' },
    { name: 'Two each', goal: 2, prog: INC, loops: 2, text: 'Each thread runs <code>counter++</code> twice. The right answer is 4. Make it end at <b>counter = 2</b>.' },
    { name: 'With a lock', goal: null, prog: LOCKED, loops: 2, text: 'The increments are now inside <code>lock</code> … <code>unlock</code>. Try to make the total anything but 4.' }];
  let lv = 0, th, counter, owner, steps, done = new Set(), msg;
  const stats = h('div', { class: 'row tight' }), goal = h('div', { class: 'rc-goal' }), stage = h('div', { class: 'rc-stage' }), out = h('div', { class: 'rc-out' }), foot = h('p', { class: 'small' });
  const lvSeg = seg(LEVELS.map((L, i) => ({ v: i, l: `${i + 1}. ${L.name}` })), 0, (v) => { lv = v; reset(); });
  function reset() {
    const L = LEVELS[lv], code = []; for (let i = 0; i < L.loops; i++) code.push(...L.prog);
    th = ['A', 'B'].map((n) => ({ n, code, pc: 0, r: null })); counter = 0; owner = null; steps = 0; msg = null; paint();
  }
  const finished = () => th.every((x) => x.pc >= x.code.length);
  function step(i) {
    const T = th[i]; if (!T || T.pc >= T.code.length || finished()) return;
    const ins = T.code[T.pc];
    if (ins.op === 'lock') { if (owner && owner !== T.n) { msg = `Thread ${T.n} is blocked: thread ${owner} holds the lock.`; paint(); return; } owner = T.n; }
    else if (ins.op === 'unlock') owner = null;
    else if (ins.op === 'load') T.r = counter; else if (ins.op === 'add') T.r = T.r + 1; else if (ins.op === 'store') counter = T.r;
    T.pc++; steps++; msg = null;
    paint();
  }
  function paint() {
    const L = LEVELS[lv];
    put(goal, h('span', { html: L.text }));
    put(stage, th.map((T, i) => h('div', { class: 'rc-thread' + (owner === T.n ? ' owns' : '') },
      h('div', { class: 'rc-th' }, h('b', null, 'Thread ' + T.n), h('span', { class: 'rc-reg' }, 'r = ', h('b', null, T.r == null ? '?' : String(T.r)))),
      h('ol', { class: 'rc-code' }, T.code.map((c, j) => h('li', { class: (j < T.pc ? 'done' : j === T.pc ? 'next' : '') }, h('code', null, c.t)))),
      btn(T.pc >= T.code.length ? 'Finished' : `Step ${T.n} ▶`, () => step(i), T.pc >= T.code.length ? '' : 'pri'))).reduce((a, el, i) => (i ? a.concat([h('div', { class: 'rc-mid' }, h('small', null, 'shared'), h('b', { class: 'rc-counter' }, String(counter)), h('small', null, 'counter'), L.prog === LOCKED ? h('span', { class: 'rc-lock' + (owner ? ' held' : '') }, owner ? `🔒 held by ${owner}` : '🔓 free') : null), el]) : [el]), []));
    th.forEach((T, i) => { const b = stage.querySelectorAll('.rc-thread .btn')[i]; if (b) b.disabled = T.pc >= T.code.length; });
    put(stats, kv('level', `${lv + 1}/${LEVELS.length}`), kv('steps', steps), kv('levels won', `${done.size}/${LEVELS.length}`));
    if (finished()) {
      const ok = L.goal == null ? false : counter === L.goal;
      if (L.goal == null || ok) done.add(lv);
      put(out, L.goal == null ? gmWin(`counter = ${counter}.`, 'However you interleave the threads, the lock keeps each increment whole, so the total is always right. That is a critical section.')
        : ok ? gmWin(`counter = ${counter}. Level won!`, lv === 0 ? 'Every order that keeps each increment together gives 2.' : 'A thread stored a stale value and wiped out the other’s work: a race condition.')
          : gmLose(`counter = ${counter}, not ${L.goal}.`, lv === 0 ? '' : 'Hint: let one thread load the counter, then switch to the other thread before it stores.'),
      h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('Try again', reset), lv + 1 < LEVELS.length && (ok || L.goal == null) ? btn('Next level ▶', () => { lv++; lvSeg.set(lv, true); reset(); }, 'pri') : null));
      put(foot, '');
    } else { put(out, msg ? h('p', { class: 'bad' }, msg) : null); put(foot, 'Click Step A or Step B (or press A / B) to run that thread’s next line. You are the scheduler: you choose who runs.'); }
  }
  const box = demoBox('Race the Counter', 'Two threads share one counter. Each counter++ is really three machine steps. You decide which thread runs next.',
    h('div', { class: 'row' }, lvSeg.el, btn('Start again', reset)), stats, goal, stage, out, foot);
  gmKeys(box, { a: () => step(0), A: () => step(0), b: () => step(1), B: () => step(1), ArrowLeft: () => step(0), ArrowRight: () => step(1) });
  root.append(box);
  reset();
  box.gmState = () => ({});
};

/* ================= Chapter 7: Dining Philosophers ================= */
DEMOS['g-dining'] = (root) => {
  const N = 5, EAT = 2.6, GAME = 60, NAMES = ['P0', 'P1', 'P2', 'P3', 'P4'];
  let ph, stick, meals, lives, timeLeft, state = 'menu', rule = 'classic', loop = null, msg = '';
  const stats = h('div', { class: 'row tight' }), table = h('div', { class: 'dp-table' }), out = h('div', { class: 'dp-out' }), foot = h('p', { class: 'small' });
  const L = (i) => i, R = (i) => (i + 1) % N;            /* chopstick i is to the left of philosopher i */
  const first = (i) => (rule === 'asym' && i % 2 === 0 ? R(i) : L(i)), second = (i) => (first(i) === L(i) ? R(i) : L(i));
  function reset(go) {
    ph = range(N).map((i) => ({ hold: [], eat: 0, hunger: 10 + rnd(25), speed: 1.2 + Math.random() * 1.6 }));
    stick = range(N).map(() => null); meals = 0; lives = 3; timeLeft = GAME; msg = ''; state = go ? 'play' : 'menu';
    if (loop) clearInterval(loop);
    loop = setInterval(tick, 100);
    paint();
    if (go) box.focus();
  }
  function tick() {
    if (state !== 'play' && state !== 'auto') return;
    if (!gmShown(box)) return;
    timeLeft = Math.max(0, timeLeft - 0.1);
    ph.forEach((p, i) => {
      if (p.eat > 0) { p.eat -= 0.1; p.hunger = Math.max(0, p.hunger - 4); if (p.eat <= 0) { p.eat = 0; p.hold.forEach((c) => { stick[c] = null; }); p.hold = []; meals++; p.hunger = 0; } }
      else {
        p.hunger += p.speed * 0.1 * (100 / 26);
        if (p.hunger >= 100 && state === 'play') { lives--; p.hunger = 30; msg = `${NAMES[i]} starved! (−1 life)`; flash(i); }
      }
    });
    if (state === 'play' && deadlocked()) { state = 'dead'; msg = ''; }
    else if (state === 'play' && (lives <= 0 || timeLeft <= 0)) state = 'over';
    paint();
  }
  function deadlocked() { return ph.every((p, i) => p.eat === 0 && p.hold.length === 1 && stick[second(i)] !== null && stick[second(i)] !== i); }
  function flash(i) { const el = table.querySelector('.dp-ph.p' + i); if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }
  function act(i) {
    if (state !== 'play') return;
    const p = ph[i]; if (p.eat > 0) return;
    const want = p.hold.length === 0 ? first(i) : second(i);
    if (stick[want] !== null) { msg = `${NAMES[i]} waits: chopstick ${want} is in use by ${NAMES[stick[want]]}.`; flash(i); paint(); return; }
    stick[want] = i; p.hold.push(want); msg = '';
    if (p.hold.length === 2) p.eat = EAT;
    if (deadlocked()) state = 'dead';
    paint();
  }
  function showDeadlock() {   /* the naive program: everyone picks up the left chopstick at once */
    reset(false); rule = 'classic'; ruleSeg.set('classic', true); state = 'auto';
    ph.forEach((p) => { p.hunger = 60; });
    let i = 0;
    const id = setInterval(() => { if (i >= N) { clearInterval(id); state = 'dead'; paint(); return; } stick[i] = i; ph[i].hold.push(i); i++; paint(); }, 450);
  }
  function paint() {
    const W = 460, C = W / 2, Rp = 168, Rc = 108;
    const pos = (a, r) => [C + r * Math.sin(a), C - r * Math.cos(a)];
    const svg = sv('svg', { viewBox: `0 0 ${W} ${W}`, class: 'dp-svg', role: 'img', 'aria-label': 'Five philosophers around a table with five chopsticks' });
    svg.append(sv('circle', { cx: C, cy: C, r: 118, class: 'dp-tab' }), sv('circle', { cx: C, cy: C, r: 34, class: 'dp-bowl' }));
    range(N).forEach((c) => {   /* chopstick c lies between philosophers c − 1 and c: drawn half-way, or next to its holder */
      const a0 = (c - 0.5) * 2 * Math.PI / N, own = stick[c];
      let a = a0, r = Rc;
      if (own !== null) { a = own * 2 * Math.PI / N + (c === L(own) ? -0.24 : 0.24); r = 128; }
      const [x1, y1] = pos(a, r - 34), [x2, y2] = pos(a, r + 28);
      svg.append(sv('line', { x1, y1, x2, y2, class: 'dp-stick' + (own !== null ? ' held' : '') }), sv('text', { x: pos(a0, Rc - 52)[0], y: pos(a0, Rc - 52)[1] + 5, class: 'dp-cnum' }, String(c)));
    });
    svg.append(sv('circle', { cx: C, cy: C, r: 34, class: 'dp-bowl' }), sv('text', { x: C, y: C + 6, class: 'dp-rice' }, '🍚'));
    put(table, h('div', { class: 'dp-wrap' }, svg, ...ph.map((p, i) => {
      const [x, y] = pos(i * 2 * Math.PI / N, Rp), st = p.eat > 0 ? 'eating' : p.hold.length ? 'holding ' + p.hold.length : 'thinking';
      return h('button', { type: 'button', class: `dp-ph p${i} ${p.eat > 0 ? 'eat' : p.hold.length ? 'hold' : ''}${state === 'dead' && p.hold.length ? ' dl' : ''}`, style: { left: (x / W * 100) + '%', top: (y / W * 100) + '%' }, onclick: () => act(i), 'aria-label': `${NAMES[i]}: ${st}` },
        h('span', { class: 'dp-face' }, p.eat > 0 ? '😋' : state === 'dead' && p.hold.length ? '😵' : p.hunger > 75 ? '😫' : p.hold.length ? '🤨' : '🙂'), h('b', null, NAMES[i]),
        h('span', { class: 'dp-meter' }, h('i', { style: { width: Math.min(100, p.hunger) + '%' }, class: p.hunger > 75 ? 'hi' : '' })));
    })));
    put(stats, kv('meals', meals), kv('time', Math.ceil(timeLeft) + ' s'), kv('lives', hearts(lives, 3), 'bad'));
    if (state === 'menu') put(out, h('div', { class: 'row', style: { justifyContent: 'center', gap: '14px' } }, btn('▶ Start', () => reset(true), 'pri big'), btn('Show me a deadlock', showDeadlock, 'big')));
    else if (state === 'dead') { const r = state === 'dead' && meals ? gmBest('g-dining-' + rule, meals) : null; put(out, gmLose('Deadlock!', `Every philosopher holds one chopstick and waits for the next one, which a neighbour holds: a circular wait. Nobody will ever eat again.${r ? ` Meals before it: ${meals}.` : ''}`), h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('▶ Play again', () => reset(true), 'pri'))); stopLoop(); }
    else if (state === 'over') { const r = gmBest('g-dining-' + rule, meals); put(out, lives > 0 ? gmWin(`Time! ${meals} meals served.`, r.isNew ? 'A new best!' : `Best with these rules: ${r.best}.`) : gmLose(`Too many philosophers starved. ${meals} meals served.`, `Best: ${r.best}.`), h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('▶ Play again', () => reset(true), 'pri'))); stopLoop(); }
    else put(out, msg ? h('p', { class: 'bad' }, msg) : h('p', { class: 'small' }, state === 'auto' ? 'Each philosopher picks up the left chopstick…' : rule === 'asym' ? 'Even philosophers (P0, P2, P4) reach for the right chopstick first.' : 'Each philosopher reaches for the left chopstick first, then the right one.'));
  }
  function stopLoop() { if (loop) { clearInterval(loop); loop = null; } }
  const ruleSeg = seg([{ v: 'classic', l: 'Classic rules' }, { v: 'asym', l: 'Even ones start right' }], rule, (v) => { rule = v; reset(false); });
  const box = demoBox('Dining Philosophers', 'Keep five philosophers fed for 60 seconds. A philosopher needs both neighbouring chopsticks to eat, and never puts one down before eating.',
    h('div', { class: 'row' }, ruleSeg.el, btn('Start again', () => reset(true))), stats, table, out, foot);
  gmKeys(box, { 0: () => act(0), 1: () => act(1), 2: () => act(2), 3: () => act(3), 4: () => act(4), Enter: () => { if (state !== 'play' && state !== 'auto') reset(true); } });
  root.append(box);
  reset(false);
  put(foot, 'Click a philosopher (or press 0–4) to pick up their next chopstick. With two, they eat.');
  box.gmState = () => ({});
};

/* ================= Chapter 8: Banker's Vault ================= */
DEMOS['g-banker'] = (root) => {
  const NP = 4, NR = 3, RN = ['A', 'B', 'C'], ROUNDS = 10;
  let total, max, alloc, avail, req, k, score, lives, state, hintUsed, last;
  const stats = h('div', { class: 'row tight' }), tbl = h('div', { class: 'bv-tbl' }), card = h('div', { class: 'bv-card' }), foot = h('p', { class: 'small' });
  const vec = (v) => '(' + v.join(', ') + ')', le = (a, b) => a.every((x, j) => x <= b[j]);
  const need = () => alloc.map((a, i) => max[i].map((x, j) => x - a[j]));
  function safe(al, av) {
    const N = al.map((a, i) => max[i].map((x, j) => x - a[j])), work = av.slice(), fin = al.map(() => false), seq = [];
    let prog = true;
    while (prog) { prog = false; for (let i = 0; i < NP; i++) if (!fin[i] && le(N[i], work)) { al[i].forEach((x, j) => { work[j] += x; }); fin[i] = true; seq.push('P' + i); prog = true; } }
    return { ok: fin.every(Boolean), seq };
  }
  function newMax(i) { max[i] = total.map((x) => 1 + rnd(Math.max(1, Math.ceil(x * 0.7)))); alloc[i] = [0, 0, 0]; }
  function setup() {
    for (;;) {
      total = [8 + rnd(4), 5 + rnd(3), 6 + rnd(4)];
      max = range(NP).map(() => total.map((x) => 1 + rnd(Math.ceil(x * 0.7))));
      alloc = max.map((m) => m.map((x) => rnd(Math.ceil(x * 0.6))));
      avail = total.map((x, j) => x - alloc.reduce((a, r) => a + r[j], 0));
      if (avail.every((x) => x >= 0) && safe(alloc.map((r) => r.slice()), avail).ok) return;
    }
  }
  function verdict(i, r) {
    if (!le(r, avail)) return { grant: false, why: `Request ${vec(r)} is more than Available ${vec(avail)}, so P${i} must wait.` };
    const al = alloc.map((x) => x.slice()), av = avail.map((x, j) => x - r[j]); al[i] = al[i].map((x, j) => x + r[j]);
    const s = safe(al, av);
    return s.ok ? { grant: true, why: `After granting, Available would be ${vec(av)} and the state is safe: &lt;${s.seq.join(', ')}&gt;.` }
      : { grant: false, why: `After granting, Available would be ${vec(av)} and no safe sequence exists (unsafe), so P${i} must wait.` };
  }
  function makeReq() {
    const N = need(), cands = [];
    for (let i = 0; i < NP; i++) {
      if (N[i].every((x) => !x)) continue;
      for (let t = 0; t < 6; t++) {
        const r = N[i].map((x) => rnd(x + 1)); if (r.every((x) => !x)) continue;
        cands.push([i, r, verdict(i, r)]);
      }
    }
    const want = Math.random() < 0.5, good = cands.filter((c) => c[2].grant === want);
    return pick(good.length ? good : cands);
  }
  function reset() { setup(); k = 0; score = 0; lives = 3; state = 'play'; req = makeReq(); hintUsed = false; last = null; paint(); box.focus(); }
  function paint() {
    const N = need();
    const head = h('tr', null, h('th', null, ''), h('th', { colspan: NR }, 'Allocation'), h('th', { colspan: NR }, 'Max'), h('th', { colspan: NR, class: 'calc' }, 'Need'));
    const head2 = h('tr', null, h('th', null, ''), ...[0, 1, 2].map((g) => RN.map((r) => h('th', { class: g === 2 ? 'calc' : '' }, r))));
    const rows = range(NP).map((i) => h('tr', { class: req && state === 'play' && req[0] === i ? 'bv-hot' : '' }, h('th', null, 'P' + i), ...alloc[i].map((x) => h('td', null, String(x))), ...max[i].map((x) => h('td', null, String(x))), ...N[i].map((x) => h('td', { class: 'calc' }, String(x)))));
    put(tbl, h('div', { class: 'scrollx' }, h('table', { class: 'tt os-mx' }, h('thead', null, head, head2), h('tbody', null, rows))),
      h('div', { class: 'bv-avail' }, h('span', null, 'Available'), ...avail.map((x, j) => h('span', { class: 'bv-coin' }, h('small', null, RN[j]), h('b', null, String(x))))));
    put(stats, kv('request', `${Math.min(k + 1, ROUNDS)}/${ROUNDS}`), kv('score', score), kv('lives', hearts(lives, 3), 'bad'));
    if (state === 'play') {
      put(card, h('p', { class: 'rush-ask' }, 'A customer is at the counter'), h('p', { class: 'rush-q', html: `<b>P${req[0]}</b> requests <b>${vec(req[1])}</b>` }),
        h('div', { class: 'bv-btns' }, btn('✔ Grant', () => decide(true), 'pri big'), btn('✋ Make it wait', () => decide(false), 'big')),
        h('p', { class: 'small' }, btn(hintUsed ? 'Hint used' : 'Hint (−5)', hint), ' '), last);
    }
  }
  function hint() {
    if (state !== 'play' || hintUsed) return;
    hintUsed = true; score -= 5;
    const [i, r] = req;
    last = h('p', { class: 'small', html: le(r, avail) ? `Request ${vec(r)} ≤ Available ${vec(avail)}. Now pretend to grant it and look for a safe sequence…` : `Compare the request with Available ${vec(avail)}.` });
    paint();
  }
  function decide(g) {
    if (state !== 'play') return;
    const [i, r, v] = req, ok = g === v.grant;
    if (ok) score += 10; else lives--;
    if (v.grant && ok) {
      avail = avail.map((x, j) => x - r[j]); alloc[i] = alloc[i].map((x, j) => x + r[j]);
    }
    let extra = '';
    if (v.grant && ok && need()[i].every((x) => !x)) { avail = avail.map((x, j) => x + alloc[i][j]); extra = ` P${i} now has its maximum, finishes and returns ${vec(alloc[i])}. A new job takes its place.`; newMax(i); }
    state = 'shown'; paint();
    put(card, h('p', { class: 'rush-q', html: `<b>P${i}</b> requested <b>${vec(r)}</b>` }), h('div', { class: 'rush-why' }, h('b', { class: ok ? 'ok' : 'bad' }, ok ? 'Correct!' : g ? 'Risky! You should have made it wait.' : 'Too careful: it was safe to grant.'), h('div', { class: 'rush-expl', html: v.why + extra }),
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '8px' } }, btn(lives <= 0 || k + 1 >= ROUNDS ? 'See the result ▶' : 'Next customer ▶', next, 'pri'))));
    put(foot, 'Press Enter for the next customer.');
  }
  function next() {
    if (state !== 'shown') return;
    k++;
    if (lives <= 0 || k >= ROUNDS) {
      state = 'end'; const r = gmBest('g-banker', score); paint();
      put(card, lives > 0 ? gmWin(`The vault survived ${ROUNDS} customers: ${score} points.`, r.isNew ? 'A new best!' : `Best: ${r.best}.`) : gmLose(`Out of lives: ${score} points.`, `Best: ${r.best}.`),
        h('p', { class: 'small' }, 'Grant only when the request fits in Available and the state after it is still safe.'), h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('▶ Play again', reset, 'pri big')));
      return;
    }
    req = makeReq(); hintUsed = false; last = null; state = 'play'; paint(); put(foot, 'Press G to grant or W to make it wait.');
  }
  const box = demoBox('Banker’s Vault', 'You are the banker. Grant a request only if the system stays in a safe state; otherwise make the customer wait.', h('div', { class: 'row' }, btn('Start again', reset)), stats, h('div', { class: 'bv-body' }, tbl, card), foot);
  gmKeys(box, { g: () => decide(true), G: () => decide(true), w: () => decide(false), W: () => decide(false), Enter: () => (state === 'shown' ? next() : state === 'play' ? null : reset()) });
  root.append(box);
  setup(); k = 0; score = 0; lives = 3; state = 'menu'; paint();
  put(card, h('div', { class: 'rush-menu' }, h('p', { class: 'rush-intro' }, `${ROUNDS} customers, three lives.`), btn('▶ Start', reset, 'pri big')));
  put(foot, 'Press G to grant or W to make it wait.');
  box.gmState = () => ({});
};

/* ================= Chapter 9: Hole Hunter ================= */
DEMOS['g-holes'] = (root) => {
  const MEM = 1000, OS = 100, ARRIVALS = 16;
  let blocks, inc, k, score, lives, state, hints = false, msg, nextId;
  const stats = h('div', { class: 'row tight' }), incoming = h('div', { class: 'hh-in' }), mem = h('div', { class: 'hh-mem' }), out = h('div'), foot = h('p', { class: 'small' });
  const holes = () => {
    const hs = []; let at = OS;
    blocks.slice().sort((a, b) => a.s - b.s).forEach((b) => { if (b.s > at) hs.push({ s: at, e: b.s }); at = b.s + b.size; });
    if (at < MEM) hs.push({ s: at, e: MEM });
    return hs;
  };
  function newProc() { return { id: 'P' + (nextId++), size: 10 * (6 + rnd(25)), life: 2 + rnd(4) }; }
  function reset() { blocks = []; nextId = 1; k = 0; score = 0; lives = 3; msg = ''; state = 'play'; inc = newProc(); paint(); box.focus(); }
  function fitsAny() { return holes().some((x) => x.e - x.s >= inc.size); }
  function place(hole) {
    if (state !== 'play') return;
    if (hole.e - hole.s < inc.size) { msg = `${inc.id} needs ${inc.size} KB, but this hole is only ${hole.e - hole.s} KB.`; paint(); return; }
    blocks.push({ id: inc.id, s: hole.s, size: inc.size, life: inc.life });
    score += inc.size / 10; msg = ''; advance();
  }
  function advance() {
    blocks.forEach((b) => { b.life--; });
    const gone = blocks.filter((b) => b.life <= 0).map((b) => b.id);
    blocks = blocks.filter((b) => b.life > 0);
    k++;
    if (k >= ARRIVALS || lives <= 0) { state = 'end'; paint(); return; }
    inc = newProc();
    if (gone.length) msg = `${gone.join(' and ')} finished and left memory.`;
    paint();
  }
  function reject() {
    if (state !== 'play') return;
    const free = holes().reduce((a, x) => a + x.e - x.s, 0);
    if (fitsAny()) { msg = `There is a hole big enough for ${inc.id}: look again!`; paint(); return; }
    lives--;
    msg = free >= inc.size ? `External fragmentation! ${free} KB are free in total, but no single hole holds ${inc.size} KB. ${inc.id} is turned away.` : `Memory is full: only ${free} KB free for ${inc.size} KB. ${inc.id} is turned away.`;
    advance();
  }
  function compact() {
    if (state !== 'play' || !blocks.length) return;
    let at = OS; blocks.sort((a, b) => a.s - b.s).forEach((b) => { b.s = at; at += b.size; });
    score = Math.max(0, score - 15); msg = 'Compaction moved every process down and merged the holes into one (−15 points: copying memory takes time).'; paint();
  }
  function paint() {
    const hs = holes(), fits = hs.filter((x) => x.e - x.s >= (inc ? inc.size : 0));
    const ff = fits[0], bf = fits.slice().sort((a, b) => (a.e - a.s) - (b.e - b.s))[0], wf = fits.slice().sort((a, b) => (b.e - b.s) - (a.e - a.s))[0];
    const pct = (x) => (x / MEM * 100) + '%';
    const parts = [h('div', { class: 'hh-os', style: { left: 0, width: pct(OS) } }, 'OS')];
    blocks.forEach((b) => parts.push(h('div', { class: 'hh-blk ' + pc(+b.id.slice(1) - 1), style: { left: pct(b.s), width: pct(b.size) }, title: `${b.id}: ${b.size} KB` }, h('b', null, b.id), h('small', null, b.size + ' KB'))));
    hs.forEach((x) => {
      const tags = hints && state === 'play' ? [x === ff ? 'first' : null, x === bf ? 'best' : null, x === wf ? 'worst' : null].filter(Boolean) : [];
      parts.push(h('button', { type: 'button', class: 'hh-hole' + (state === 'play' && x.e - x.s >= inc.size ? ' fits' : ''), style: { left: pct(x.s), width: pct(x.e - x.s) }, onclick: () => place(x), disabled: state !== 'play', title: `hole of ${x.e - x.s} KB` },
        h('small', null, (x.e - x.s) + ' KB'), tags.length ? h('span', { class: 'hh-tags' }, tags.join(' · ')) : null));
    });
    put(mem, h('div', { class: 'hh-bar' }, parts), h('div', { class: 'hh-scale' }, h('span', null, '0'), h('span', null, MEM + ' KB')));
    if (state === 'play') put(incoming, h('span', { class: 'hh-lab' }, 'Next process'), h('span', { class: 'hh-proc ' + pc(+inc.id.slice(1) - 1) }, h('b', null, inc.id), ` ${inc.size} KB`), h('span', { class: 'small' }, `stays for ${inc.life} more arrivals`),
      btn('No hole fits ✕', reject), btn('Compact (−15)', compact));
    else if (state === 'end') { const r = gmBest('g-holes', score); put(incoming, lives > 0 ? gmWin(`All ${ARRIVALS} arrivals handled: ${score} points.`, r.isNew ? 'A new best!' : `Best: ${r.best}.`) : gmLose(`Out of lives: ${score} points.`, `Best: ${r.best}.`), btn('▶ Play again', reset, 'pri')); }
    put(out, msg ? h('p', { class: /fragmentation|full|only|look/.test(msg) ? 'bad' : 'small' }, msg) : null);
    put(stats, kv('arrival', `${Math.min(k + 1, ARRIVALS)}/${ARRIVALS}`), kv('score', score), kv('lives', hearts(lives, 3), 'bad'), kv('free', hs.reduce((a, x) => a + x.e - x.s, 0) + ' KB'));
  }
  const hintSw = tsw('Show first / best / worst fit', false, (v) => { hints = !!v; paint(); });
  const box = demoBox('Hole Hunter', 'Processes arrive and leave. Put each one into a free hole in memory. If no single hole is big enough, it is turned away.', h('div', { class: 'row' }, hintSw.el, btn('Start again', reset)), stats, incoming, mem, out, foot);
  gmKeys(box, { x: reject, X: reject, c: compact, C: compact, Enter: () => { if (state !== 'play') reset(); } });
  root.append(box);
  blocks = [{ id: 'P1', s: 100, size: 200, life: 1 }, { id: 'P2', s: 420, size: 150, life: 1 }, { id: 'P3', s: 700, size: 120, life: 1 }]; nextId = 4; k = 0; score = 0; lives = 3; state = 'menu'; inc = null; paint();
  put(incoming, h('div', { class: 'rush-menu' }, h('p', { class: 'rush-intro' }, `${ARRIVALS} arrivals, three lives.`), btn('▶ Start', reset, 'pri big')));
  put(foot, 'Click a hole to load the process there. X: no hole fits. C: compact memory.');
  box.gmState = () => ({});
};

/* ================= Chapter 10: Frame Keeper ================= */
DEMOS['g-frames'] = (root) => {
  const CLASSIC = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  let ref, nf = 3, src = 'random', i, frames, faults, state, log, lastMsg;
  const stats = h('div', { class: 'row tight' }), strip = h('div', { class: 'fk-strip' }), fr = h('div', { class: 'fk-frames' }), out = h('div'), foot = h('p', { class: 'small' });
  function makeRef() {
    if (src === 'classic') return CLASSIC.slice();
    const r = []; let base = rnd(3);
    for (let k = 0; k < 16; k++) { if (Math.random() < 0.25) base = rnd(4); r.push(Math.random() < 0.75 ? base + rnd(3) : rnd(7)); }
    return r;
  }
  function reset() { ref = makeRef(); i = 0; frames = []; faults = 0; log = []; lastMsg = null; state = 'play'; auto(); box.focus(); }
  function auto() {   /* hits and free frames need no decision: run them until a choice is needed */
    while (i < ref.length) {
      const p = ref[i];
      if (frames.includes(p)) { log.push({ p, hit: true }); i++; continue; }
      if (frames.length < nf) { frames.push(p); faults++; log.push({ p, hit: false }); i++; continue; }
      break;
    }
    if (i >= ref.length) state = 'end';
    paint();
  }
  function evict(j) {
    if (state !== 'play') return;
    const p = ref[i], v = frames[j]; frames[j] = p; faults++; log.push({ p, hit: false, v }); i++;
    lastMsg = `Page ${p} replaced page ${v}.`;
    auto();
  }
  function paint() {
    put(strip, ref.map((p, k) => h('span', { class: 'fk-ref' + (k < i ? (log[k] && log[k].hit ? ' hit' : ' miss') : k === i && state === 'play' ? ' cur' : '') }, String(p))));
    const nextUse = (x) => { const k = ref.indexOf(x, i + 1); return k < 0 ? '—' : `in ${k - i}`; };
    put(fr, range(nf).map((j) => {
      const x = frames[j];
      return h('button', { type: 'button', class: 'fk-frame' + (x == null ? ' empty' : ''), onclick: () => evict(j), disabled: state !== 'play' || x == null }, h('small', null, 'frame ' + j), h('b', null, x == null ? '' : String(x)),
        x != null && showNext ? h('span', { class: 'fk-next' }, 'next use ' + nextUse(x)) : null);
    }));
    put(stats, kv('reference', `${Math.min(i + (state === 'play' ? 1 : 0), ref.length)}/${ref.length}`), kv('page faults', faults, 'bad'));
    if (state === 'play') put(out, h('p', { class: 'rush-q', html: `Page <b>${ref[i]}</b> is not in memory and every frame is full. Click the page to throw out.` }), lastMsg ? h('p', { class: 'small' }, lastMsg) : null);
    else if (state === 'end') {
      const c = (a) => pageReplace(ref, nf, a).filter((s) => s.fault).length, opt = c('opt'), lru = c('lru'), fifo = c('fifo');
      const stars = faults <= opt ? 3 : faults <= Math.min(lru, fifo) ? 2 : 1, r = gmBest(`g-frames-${src}-${nf}`, faults, true);
      put(out, h('div', { class: 'bs-score' }, h('span', { class: 'bs-stars', 'aria-label': `${stars} of 3 stars` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
        tableEl(['Who chose', 'Page faults'], [[h('b', null, 'You'), h('b', null, String(faults))], ['FIFO', String(fifo)], ['LRU', String(lru)], ['Optimal', String(opt)]], 'tt bs-tab')),
        stars === 3 ? gmWin('As good as the optimal algorithm!', 'You threw out the page used furthest in the future. Real systems cannot see the future, so they approximate it with LRU.') : h('p', { class: 'small' }, 'Tip: look ahead in the string and throw out the page that is needed last (or never).'),
        h('div', { class: 'row', style: { justifyContent: 'center' } }, btn('▶ New string', reset, 'pri')));
      put(foot, r.isNew ? `A new best: ${r.best} faults.` : `Your best for this string type and frame count: ${r.best} faults.`);
    }
  }
  let showNext = false;
  const srcSeg = seg([{ v: 'random', l: 'Random string' }, { v: 'classic', l: 'Class example' }], src, (v) => { src = v; reset(); });
  const nSeg = seg([3, 4].map((v) => ({ v, l: v + ' frames' })), nf, (v) => { nf = v; reset(); });
  const nextSw = tsw('Show next use', false, (v) => { showNext = !!v; paint(); });
  const box = demoBox('Frame Keeper', 'Memory has room for only a few pages. When a page fault comes and every frame is full, you choose the victim. Beat FIFO and LRU.',
    h('div', { class: 'row' }, srcSeg.el, nSeg.el, nextSw.el, btn('Start again', reset)), stats, strip, fr, out, foot);
  gmKeys(box, { 1: () => evict(0), 2: () => evict(1), 3: () => evict(2), 4: () => evict(3), Enter: () => { if (state === 'end') reset(); } });
  root.append(box);
  reset(); put(foot, 'Green = hit, red = page fault. Click a frame (or press 1–4) to replace its page.');
  box.gmState = () => ({});
};

/* ================= every game: How to play and Full screen ================= */
const GAME_HELP = {
  'g-mode': ['Each card is one machine instruction or action.', 'Choose <b>User mode is fine</b> or <b>Kernel mode only</b> (keys 1 and 2) before the bar runs out.', 'Right answers score 10 points plus the seconds left; three right in a row add a bonus.', 'Three wrong answers end the round.'],
  'g-syscall': ['Each card is a job a program wants done.', 'Pick the system call that does it (keys 1–4) before the bar runs out.', 'After each answer you see the type of the call: process control, file management, device management, information maintenance, communications or protection.', 'Three wrong answers end the round.'],
  'g-states': ['The five columns are the process states; the chips are processes.', 'Read the event, then click the state the named process moves to (or press 1–5).', 'Only one process can be running, because there is one CPU.', 'Three wrong moves end the round.'],
  'g-amdahl': ['Each round shows how much of a program must run serially.', 'Drag the slider (or use ← →) to guess the best possible speedup on the given number of cores, then lock it in.', 'Up to 100 points per round, fewer the further off you are.', 'The last round asks for the limit with unlimited cores.'],
  'g-sched': ['Five processes, each with an arrival time and a CPU burst.', 'When the CPU is free, click a process in the ready queue (or press 1–5); it runs to the end of its burst.', 'Waiting time = when it starts − when it arrived. Keep the average low.', 'At the end you see FCFS, SJF and the best possible order for the same processes.'],
  'g-race': ['Each thread runs <code>counter++</code>, which is three steps: load, add one, store.', 'Click <b>Step A</b> or <b>Step B</b> (or press A / B) to run that thread’s next line: you are the scheduler.', 'Each level has a goal for the final counter. Level 2 asks you to lose an update on purpose.', 'Level 4 adds a lock. See whether you can still break it.'],
  'g-dining': ['Five philosophers share five chopsticks; each needs the chopstick on both sides to eat.', 'Click a philosopher (or press 0–4) to pick up their next chopstick: left first, then right.', 'A philosopher holding one chopstick keeps it until they have eaten. If everyone holds one, nobody can eat: deadlock, game over.', 'Hunger bars fill up; a philosopher who starves costs a life. Serve as many meals as you can in 60 seconds.', '“Even ones start right” is the asymmetric fix from the slides: try to cause a deadlock with it.'],
  'g-banker': ['The table shows what each process holds (Allocation), may ask for (Max) and still needs (Need).', 'A process requests some resources. Grant it (G) or make it wait (W).', 'Grant only if the request fits in Available and the state afterwards is still safe.', 'A process that reaches its Max finishes and returns everything. A hint costs 5 points.'],
  'g-holes': ['The bar is memory: the OS at the left, processes in colour, free holes in grey.', 'Click a hole to load the next process at its start. Holes that are big enough are outlined.', 'If no single hole fits, press <b>No hole fits</b>: that costs a life. Compacting merges the holes but costs points.', 'Turn on the first / best / worst fit labels to see what each strategy would choose.'],
  'g-frames': ['The strip is the reference string; the boxes are the page frames.', 'Hits and free frames are handled for you. When every frame is full, click the page to throw out (or press 1–4).', 'You can see the whole future string. Use it.', 'At the end your page faults are compared with FIFO, LRU and the optimal algorithm.']
};
const GAME_NAME = { 'g-mode': 'Kernel or User?', 'g-syscall': 'Syscall Rush', 'g-states': 'Process Juggler', 'g-amdahl': 'Speedup Sniper', 'g-sched': 'Be the Scheduler', 'g-race': 'Race the Counter', 'g-dining': 'Dining Philosophers', 'g-banker': 'Banker’s Vault', 'g-holes': 'Hole Hunter', 'g-frames': 'Frame Keeper' };
const GAME_ICON = { 'g-mode': '🛡️', 'g-syscall': '📞', 'g-states': '🔄', 'g-amdahl': '⚡', 'g-sched': '⏱️', 'g-race': '🏁', 'g-dining': '🍜', 'g-banker': '🏦', 'g-holes': '🧱', 'g-frames': '🗂️' };
/* every game box is laid out like a game screen: a title bar (icon, name | How to play, Full screen),
   a control deck (the game's controls | its score chips) and the board. The game's elements are moved, never rebuilt. */
function addGameTools(box, id) {
  if (!box || box.querySelector('.gm-tools')) return;
  box.classList.add('gm');
  const title = box.querySelector(':scope > h3'), tag = box.querySelector(':scope > p.sub');
  const ctrls = h('div', { class: 'gm-ctrls' }), stats = h('div', { class: 'gm-stats' });
  Array.from(box.children).filter((k) => k !== title && k !== tag).slice(0, 2).forEach((k) => {
    const els = Array.from(k.children);
    if (k.classList.contains('row')) (els.length && els.every((e) => e.classList.contains('kv')) ? stats : ctrls).append(k);
  });
  const deck = h('div', { class: 'gm-deck' }, ctrls.children.length ? ctrls : null, stats.children.length ? stats : null);
  const help = h('div', { class: 'gm-help', hidden: true, role: 'dialog', 'aria-label': 'How to play' }, h('h4', null, 'How to play'), tag ? h('p', null, tag.textContent) : null, h('ul', null, (GAME_HELP[id] || ['Click and play.']).map((t) => h('li', { html: t }))),
    btn('Got it', () => { help.hidden = true; helpBtn.classList.remove('on'); }, 'pri'));
  const tbtn = (ic, label, fn) => { const b = btn('', fn, 'gm-tb'); b.append(h('span', { class: 'gm-tb-ic', 'aria-hidden': 'true' }, ic), h('span', { class: 'gm-tb-l' }, label)); b.title = label; return b; };
  const fsBtn = tbtn('⛶', 'Full screen', () => {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (box.requestFullscreen || box.webkitRequestFullscreen) (box.requestFullscreen || box.webkitRequestFullscreen).call(box);
  });
  const sync = () => { const on = (document.fullscreenElement || document.webkitFullscreenElement) === box; fsBtn.querySelector('.gm-tb-ic').textContent = on ? '✕' : '⛶'; fsBtn.querySelector('.gm-tb-l').textContent = on ? 'Exit full screen' : 'Full screen'; if (on) box.focus(); };
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
  const helpBtn = tbtn('?', 'How to play', () => { help.hidden = !help.hidden; helpBtn.classList.toggle('on', !help.hidden); });
  if (tag) tag.remove();
  const bar = h('div', { class: 'gm-bar' }, h('div', { class: 'gm-id' }, h('span', { class: 'gm-ico', 'aria-hidden': 'true' }, GAME_ICON[id] || '🎮'), h('div', { class: 'gm-ttl' }, title)),
    h('div', { class: 'gm-tools', role: 'toolbar', 'aria-label': 'Game tools' }, helpBtn, fsBtn));
  if (title && GAME_NAME[id]) title.textContent = GAME_NAME[id];
  box.prepend(bar, help, deck);
  if (!deck.children.length) deck.remove();
}
Object.keys(GAME_NAME).forEach((id) => {
  const make = DEMOS[id]; if (!make) return;
  DEMOS[id] = (root) => { make(root); addGameTools(root.querySelector('.demo'), id); };
});
/* in full screen the slide keys must not change the slide underneath the game */
document.addEventListener('keydown', (e) => {
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (fs && fs.classList && fs.classList.contains('gm') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' ', 'Home', 'End', 'f', 'F', 'm', 'M'].includes(e.key)) e.stopImmediatePropagation();
});
