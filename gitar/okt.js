/* Gitarøkta: flyten. Fire deler med klokke. Klokka bestemmer når du går videre. */
(function () {
'use strict';
const $ = s => document.querySelector(s), rnd = a => a[Math.floor(Math.random() * a.length)], T = TK.today();
const KEY = 'gitar.v1', fresh = () => ({ v: 1, n: 0, it: {}, foc: {}, lastP: '', wu: {}, bk: {}, bpm: {}, days: [] });
let S = fresh(); try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const addD = (s, n) => { const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d + n), p = v => String(v).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };
const PK = Object.keys(GI.PIL), RT = ['Ikke', 'Nesten', 'Satt'];
const PART = [
  { t: 'Oppvarming', s: 120, c: '#F1BF1C', fg: '#17161A' }, { t: 'Lyntest', s: 120, c: '#E4432D', fg: '#fff' },
  { t: 'Dagens pilar', s: 240, c: '#2D5AD6', fg: '#fff' }, { t: 'Musikk', s: 240, c: '#2E9C5A', fg: '#fff' }];
const speed = location.hostname === 'localhost' && +new URLSearchParams(location.search).get('fart') || 1; // bare for testing lokalt

/* ---------- valg av stoff ---------- */
const st = id => S.it[id], due = id => st(id) && st(id).due <= T;
function newIn(p, skip) { const c = GI.IT.filter(x => x.p === p && !st(x.id) && !skip.includes(x.id)), m = Math.min(...c.map(x => x.lv)); return c.find(x => x.lv === m); }
function test() {
  const out = [], ids = () => out.map(x => x.id), pick = p => {
    const c = GI.IT.filter(x => x.p === p && !ids().includes(x.id));
    const d = c.filter(x => due(x.id)).sort((a, b) => st(a.id).s - st(b.id).s || (st(a.id).due < st(b.id).due ? -1 : 1))[0];
    return d || newIn(p, ids()) || c.sort((a, b) => st(a.id).last < st(b.id).last ? -1 : 1)[0];
  };
  PK.forEach(p => out.push(pick(p)));
  const more = GI.IT.filter(x => due(x.id) && !ids().includes(x.id)).sort((a, b) => st(a.id).s - st(b.id).s)[0]; out.push(more || pick(rnd(PK)));
  return out.sort(() => Math.random() - .5).map(it => ({ it, pc: rnd(GI.keysFor(it)) }));
}
function rate(id, r) {
  const o = S.it[id] || (S.it[id] = { n: 0, iv: 0, s: 0, due: T, last: '' });
  if (o.n && o.last === T && o.s === 2 && r === 2) return; // allerede godkjent i dag
  o.n++; o.s = r; o.last = T; o.iv = r === 2 ? (o.iv ? Math.min(60, Math.round(o.iv * 2.3)) : 3) : r === 1 ? 2 : 1; o.due = addD(T, o.iv); save();
}
/* aldri samme pilar to økter på rad, så du ikke blir hengende */
function focus(res) {
  const old = p => S.foc[p] || 0, not = p => p !== S.lastP;
  for (const r of [0, 1]) { const m = res.filter(x => x.r === r && not(x.it.p)).sort((a, b) => old(a.it.p) - old(b.it.p))[0]; if (m) return { it: m.it, pc: m.pc, why: r ? 'Denne satt nesten.' : 'Denne bommet du på.' }; }
  const p = PK.filter(not).sort((a, b) => old(a) - old(b))[0], n = newIn(p, []), w = GI.IT.filter(x => x.p === p && st(x.id)).sort((a, b) => st(a.id).s - st(b.id).s || st(a.id).iv - st(b.id).iv)[0], it = w && st(w.id).s < 2 ? w : n || w;
  return { it, pc: rnd(GI.keysFor(it)), why: it === n ? 'Alt satt. Her er noe nytt.' : 'Lenge siden sist.' };
}
const least = (a, m) => a.slice().sort((x, y) => (m[x.id] || 0) - (m[y.id] || 0))[0];
const nextWU = () => least(GI.WU, S.wu), nextBK = () => least(GI.BK.slice(0, Math.min(5, 2 + Math.floor(S.n / 2))), S.bk);

/* ---------- gripebrett ---------- */
const CL = ['#E4432D', '#EE8B2A', '#EE8B2A', '#F1BF1C', '#F1BF1C', '#2E9C5A', '#2D5AD6', '#2D5AD6', '#7A4FCF', '#7A4FCF', '#DB5A9C', '#DB5A9C'];
const LB = ['R', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
function box(n, gh = [], H = 34, all = []) {
  const fr = [...n, ...gh, ...all].map(x => x.f), hi = Math.max(...fr), pos = fr.filter(f => f > 0); let lo = Math.min(...pos); if (hi <= 4 || fr.includes(0)) lo = 1;
  const rows = Math.max(4, hi - lo + 1), W = 32, X = s => 30 + s * W, Y = f => f === 0 ? 14 : 28 + (f - lo + .5) * H; let g = '';
  for (let j = 0; j <= rows; j++) g += `<line x1="${X(0)}" x2="${X(5)}" y1="${28 + j * H}" y2="${28 + j * H}" stroke="#17161A" stroke-width="${j === 0 && lo === 1 ? 6 : 1.5}" opacity="${j === 0 && lo === 1 ? 1 : .35}"/>`;
  for (let s = 0; s < 6; s++) g += `<line x1="${X(s)}" x2="${X(s)}" y1="28" y2="${28 + rows * H}" stroke="#17161A" stroke-width="${2.4 - s * .25}" opacity=".55"/>`;
  for (let j = 0; j < rows; j++) if (j === 0 || [3, 5, 7, 9, 12].includes(lo + j)) g += `<text x="8" y="${Y(lo + j) + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#6E695F">${lo + j}</text>`;
  gh.forEach(x => { if (!n.some(y => y.s === x.s && y.f === x.f)) g += `<circle cx="${X(x.s)}" cy="${Y(x.f)}" r="11" fill="#EAE4D7" stroke="#8D867A" stroke-width="2.5" stroke-dasharray="4 3"/>`; });
  n.forEach(x => { const c = x.l ? '#17161A' : CL[x.iv], dk = !x.l && [1, 2, 3, 4].includes(x.iv); g += `<circle cx="${X(x.s)}" cy="${Y(x.f)}" r="13.5" fill="${c}"/><text x="${X(x.s)}" y="${Y(x.f) + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${dk ? '#17161A' : '#fff'}">${x.l || LB[x.iv]}</text>`; });
  return `<svg viewBox="0 0 208 ${36 + rows * H}" role="img" aria-label="Gripebrett">${g}</svg>`;
}
const figs = {}; let fid = 0;
function fig(n, cap, o = {}) { const id = ++fid; figs[id] = { n, down: o.down }; return `<figure data-f="${id}" role="button" tabindex="0" aria-label="Hør ${cap || 'formen'}">${cap ? `<figcaption>${cap}</figcaption>` : ''}${box(n, o.gh, o.H, o.all)}</figure>`; }
document.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f && figs[f.dataset.f] && !figs[f.dataset.f].mute) LYD.shape(figs[f.dataset.f].n, figs[f.dataset.f].down); });

/* ---------- start ---------- */
function home() {
  const w = nextWU(), b = nextBK(); document.title = 'Tonkey · Gitarøkta'; E = null;
  $('#s').hidden = $('#g').hidden = true; $('#h').hidden = false; $('#o').innerHTML = '';
  $('#h').innerHTML = `<div class="tp"><button class="ico" id="bk" aria-label="Til Tonkey"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>Tonkey</div>
<section class="hero"><h1>Gitarøkta</h1><ol>${[w.t, 'Seks kort på tvers av pilarene', 'Velges ut fra lyntesten', b.t].map((x, i) => `<li><i style="background:${PART[i].c}"></i><span>${PART[i].t}<small>${x}</small></span><em>${PART[i].s / 60} min</em></li>`).join('')}</ol><button class="btn y" id="go">Start økta</button></section>
${SPILL.cards()}
<p class="mut" style="font-size:14px">${S.n ? `${S.n} ${S.n === 1 ? 'økt' : 'økter'} gjennomført. ` : ''}Spillene og Gitarøkta deler fremgang: Det du bommer på her, kommer tilbake i lyntesten. All tid teller med i Tonkey-streaken.</p>`;
  $('#bk').onclick = () => location.href = TK.root;
  $('#go').onclick = begin;
}

/* ---------- klokke ---------- */
let E = null, raf = 0, lastT = 0, wl = null;
async function wake() { try { wl = await navigator.wakeLock.request('screen'); } catch (e) {} }
const mm = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const setC = (c, fg) => { document.documentElement.style.setProperty('--c', c); document.documentElement.style.setProperty('--fg', fg); };
function begin() { LYD.ac(); wake(); E = { p: -1, el: 0, res: [], cards: test(), xp: 0, run: 0, bonus: 0 }; $('#h').hidden = true; $('#s').hidden = false; $('#seg').innerHTML = PART.map(p => `<u><i style="background:${p.c}"></i></u>`).join(''); lastT = performance.now(); clearInterval(raf); raf = setInterval(tick, 100); part(0); }
function tick() {
  const now = performance.now(), dt = Math.min(1, (now - lastT) / 1000) * speed; lastT = now; if (!E || E.pause) return;
  if (E.gate) { E.gate.t += dt; const i = $('#o .cd i'); if (i) i.style.width = Math.min(100, E.gate.t / 5 * 100) + '%'; if (E.gate.t >= 5) openPart(); return; }
  if (!E.run) return; E.el += dt; const P = PART[E.p], left = P.s - E.el;
  $('#clk').textContent = mm(left); $('#seg').children[E.p].firstChild.style.width = Math.min(100, E.el / P.s * 100) + '%';
  if (E.tick) E.tick(E.el, left); if (left <= 0 && !(E.hold && E.hold(-left))) endPart();
}
function credit() { if (E && E.el > 0 && !E.cred) { E.cred = 1; const s = Math.min(E.el, PART[E.p].s + 20), xp = Math.round(s / 60 * 5); E.xp += xp; TK.addTime(s, xp); } }
function part(i) {
  E.p = i; E.el = 0; E.cred = 0; E.run = 0; E.tick = E.hold = null; LYD.stop(); const P = PART[i]; setC(P.c, P.fg);
  if (i === 2) { E.foc = focus(E.res); const pl = GI.PIL[E.foc.it.p]; P.sub = `${pl.n}. ${E.foc.why}`; }
  if (i === 3) E.bk = nextBK();
  if (i === 0) E.wu = nextWU();
  const txt = [i === 0 && E.wu.t + '. To rolige minutter.', 'Seks kort. Spill, se fasiten, og vær ærlig.', P.sub, i === 3 && `${E.bk.t}. Bruk det du nettopp øvde på.`][i];
  $('#o').innerHTML = `<div class="ov" role="dialog" aria-label="${P.t}"><p style="font-size:16px;font-weight:800">Del ${i + 1} av 4 · ${P.s / 60} min</p><h1>${P.t}</h1><p>${txt}</p><div class="cd"><i></i></div></div>`;
  E.gate = { t: 0 }; $('#o .ov').onclick = openPart;
}
function openPart() { if (!E || !E.gate) return; E.gate = null; $('#o').innerHTML = ''; E.run = 1; [warm, cards, pillar, music][E.p](); tick(); }
function endPart() { if (!E || E.gate) return; credit(); E.run = 0; LYD.stop(); if (E.p === 3) return finish(); LYD.chime(); part(E.p + 1); }
function pause(auto) {
  if (!E || E.pause || E.done) return; E.pause = 1; LYD.stop();
  const d = document.createElement('div'); d.className = 'ov pz'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Pause'); d.innerHTML = '<h1>Pause</h1><p>Klokka står. Økta venter.</p><button class="btn" id="pr">Fortsett</button><button class="btn alt" id="pq">Avslutt økta</button>'; document.body.appendChild(d);
  d.querySelector('#pr').onclick = () => { d.remove(); LYD.ac(); wake(); E.pause = 0; lastT = performance.now(); if (E.resume && E.run) E.resume(); };
  d.querySelector('#pq').onclick = () => { credit(); d.remove(); clearInterval(raf); E = null; if (wl) wl.release().catch(() => {}); home(); };
}
$('#pz').onclick = () => pause(); $('#sk').onclick = () => { if (E && E.run) endPart(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(1); });
addEventListener('pagehide', credit);

/* ---------- 1: oppvarming ---------- */
function tempo(id, def, onCh) {
  const get = () => S.bpm[id] || def, set = d => { S.bpm[id] = Math.max(40, Math.min(180, get() + d)); save(); $('#bpm').textContent = get() + ' bpm'; onCh(get()); };
  return { get, html: () => `<div class="met"><button id="bm" aria-label="10 bpm saktere">−10</button><p id="bpm" aria-live="polite">${get()} bpm</p><button id="bp" aria-label="10 bpm raskere">+10</button></div>`, bind: () => { $('#bm').onclick = () => set(-10); $('#bp').onclick = () => set(10); } };
}
const beats = i => { const b = document.querySelectorAll('.bt i'); b.forEach((x, j) => x.classList.toggle('on', j === i)); };
function warm() {
  const w = E.wu; S.wu[w.id] = (S.wu[w.id] || 0) + 1; save(); let pic, nm = w.t;
  const tm = tempo('wu:' + w.id, w.bpm, b => LYD.bpm(b));
  if (w.key) { const it = GI.IT.find(x => x.id === (S.wu[w.id] % 2 ? 'sk:dur:0' : 'sk:moll:0')), pc = rnd(GI.keysFor(it)); nm = it.title(pc) + ', nedover'; pic = `<div class="pic">${fig(GI.place(it, pc).n, '', { down: 1 })}</div>`; }
  else pic = w.rh ? `<div class="rh">${[0, 1, 2, 3].map(b => `<span>${[0, 1, 2, 3].map(j => `<i class="${w.rh[b * 4 + j] ? 'a' : ''}">${j ? '' : b + 1}</i>`).join('')}</span>`).join('')}</div>` : `<div class="pic">${fig(w.n, '')}</div>`;
  $('#b').innerHTML = `<h2>${nm}</h2><p class="l">${w.d}</p>${pic}<div class="bt"><i></i><i></i><i></i><i></i></div>${tm.html()}`; tm.bind();
  if (w.n) figs[fid].mute = 1;
  E.resume = () => LYD.metro(tm.get(), i => { if (w.rh) { document.querySelectorAll('.rh i').forEach((x, j) => x.classList.toggle('on', j === i % 16)); beats(Math.floor(i / 4) % 4); } else beats(i % 4); }, w.rh ? 4 : 1); E.resume();
}
/* ---------- 2: lyntest ---------- */
function cards() {
  let i = 0, shown = 0; E.resume = null; E.hold = over => shown && over < 15;
  const next = () => { if (i >= E.cards.length || E.el >= PART[1].s) return endPart(); shown = 0; const { it, pc } = E.cards[i], pl = GI.PIL[it.p]; setC(pl.c, pl.fg);
    $('#b').innerHTML = `<div class="qq"><span class="kk">${pl.n} · kort ${i + 1} av ${E.cards.length}</span><h2>${it.title(pc)}</h2><p>${it.sub[0].toUpperCase() + it.sub.slice(1)}</p></div><button class="btn" id="ans">Vis fasit</button>`;
    $('#ans').onclick = () => { shown = 1; const p = GI.place(it, pc);
      $('#b').innerHTML = `<h2>${it.title(pc)}</h2><p class="l">${it.sub[0].toUpperCase() + it.sub.slice(1)}</p><div class="pic">${fig(p.n, '', { down: it.down })}</div><p class="l">${it.tip}</p><div class="r3">${RT.map((x, r) => `<button class="R${r}" data-r="${r}">${x}</button>`).join('')}</div>`;
      document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = +b.dataset.r; rate(it.id, r); E.res.push({ it, pc, r }); i++; next(); }); }; };
  next();
}
/* ---------- 3: dagens pilar ---------- */
/* neste form i samme pilar når den forrige sitter: det svakeste eller letteste du ikke kan */
function nextForm(p, used) {
  const c = GI.IT.filter(x => x.p === p && !used.includes(x.id)), k = x => (st(x.id) ? st(x.id).s : .5) * 10 + x.lv;
  return c.sort((a, b) => k(a) - k(b))[0];
}
function pillar() {
  const LAB = ['Anker', 'Ny form', 'Ny toneart'], BTN = ['Videre til ny form', 'Sitter. Ny toneart', 'Sitter. Neste form'], SEC = [30, 90, 60, 60], used = [];
  const p = E.foc.it.p, pl = GI.PIL[p]; setC(pl.c, pl.fg); S.foc[p] = Date.now(); S.lastP = p; E.resume = null;
  let it, pc, ks, k = 0, from = 0;
  const load = (x, key, step) => {
    it = x; pc = key; k = step; used.push(it.id); ks = GI.keysFor(it).filter(j => j !== pc).sort(() => Math.random() - .5);
    if (!st(it.id)) S.it[it.id] = { n: 0, iv: 1, s: 0, due: addD(T, 1), last: T }; save();
  };
  const draw = () => {
    const key = k < 2 ? pc : ks[k - 2], P = GI.place(it, key), an = GI.anchorName(it, key), sub = it.sub[0].toUpperCase() + it.sub.slice(1);
    const lab = `<div class="steps">${LAB.map((x, j) => `<span class="${j === Math.min(k, 2) ? 'on' : ''}">${x}</span>`).join('')}</div>`;
    const body = k === 0 ? `<h2>${an}</h2><p class="l">Spill grepet du kan: ${GI.anchorWord(it)}. Finn grunntonen og hør akkorden.</p><div class="pic">${fig(P.a, '')}</div>`
      : `<h2>${it.title(key)}</h2><p class="l">${k === 1 ? it.tip + ' Veksle: anker, ny form, anker.' : `Samme vei: først ${an}, så den nye formen.`}</p><div class="pic">${fig(P.a, 'Anker', { H: 58 })}${fig(P.n, 'Ny form', { H: 58, gh: it.p === 'sk' || it.p === 'arp' ? [] : P.a, down: it.down })}</div><p class="mut" style="font-size:14px;font-weight:600">${sub}. Trykk på et brett for å høre.</p>`;
    $('#b').innerHTML = `${lab}${body}<button class="btn" id="nx">${BTN[Math.min(k, 2)]}</button>`;
    $('#nx').onclick = () => { if (k >= 2) { rate(it.id, 2); fresh(); } else step(); };
  };
  const step = () => { if (k === 3) return fresh(); k++; from = E.el; draw(); };
  const fresh = () => { const n = nextForm(p, used); if (!n) return endPart(); load(n, rnd(GI.keysFor(n)), 1); from = E.el; draw(); };
  load(E.foc.it, E.foc.pc, 0); draw();
  E.tick = (el, left) => { if (left > 0 && el - from >= SEC[k]) { LYD.chime(); step(); } };
}
/* ---------- 4: musikk ---------- */
function music() {
  const bk = E.bk, p = E.foc.it.p, n = S.bk[bk.id] || 0, key = bk.ks[n % bk.ks.length], pl = GI.PIL[p]; S.bk[bk.id] = n + 1; save(); setC(pl.c, pl.fg);
  const nm = bk.ch.map(([d, q]) => GI.chord((key + d) % 12, q)), sh = GI.shapesFor(p, bk, key), dif = nm.findIndex(x => x !== nm[0]);
  const task = GI.TASK[p][S.n % 2].replace('{a}', nm[0]).replace('{b}', nm[dif]), uniq = sh.filter((x, i) => sh.findIndex(y => y.name === x.name) === i);
  const extra = p === 'sk' && bk.id === '251m' ? ` Over ${nm[1]} kan du heve septimen i skalaen.` : '';
  const two = uniq.length > 2, base = fid; // flere enn to akkorder: vis bare nå og neste
  const pair = c => { let k = c; do k = (k + 1) % sh.length; while (sh[k].name === sh[c].name); fid = base; return fig(sh[c].n, `Nå: ${sh[c].name}`, { H: 48 }).replace('<figure', '<figure class="on"') + fig(sh[k].n, `Neste: ${sh[k].name}`, { H: 48 }); };
  const tm = tempo('bk:' + bk.id, bk.bpm, b => LYD.bpm(b));
  LYD.keys(1);
  $('#b').innerHTML = `<h2 style="font-size:clamp(24px,7vw,30px)">${task}${extra}</h2><div class="chs">${nm.map(x => `<span>${x}</span>`).join('')}</div><div class="bt"><i></i><i></i><i></i><i></i></div><div class="pic">${two ? pair(0) : uniq.map(x => fig(x.n, x.name, { down: x.all, H: uniq.length > 1 ? 48 : 34 })).join('')}</div>${tm.html()}<button class="btn alt" id="ky" aria-pressed="false">Skru av tangentene</button>`; tm.bind();
  $('#ky').onclick = () => { const v = LYD.keys() ? 0 : 1; LYD.keys(v); $('#ky').textContent = v ? 'Skru av tangentene' : 'Skru på tangentene'; $('#ky').setAttribute('aria-pressed', String(!v)); };
  const cs = document.querySelectorAll('.chs span'), fs = document.querySelectorAll('.pic figure'), mark = c => { cs.forEach((x, j) => x.classList.toggle('on', j === c)); if (two) { $('.pic').innerHTML = pair(c); return; } if (p !== 'sk') { const u = uniq.findIndex(x => x.name === sh[c].name); fs.forEach((x, j) => x.classList.toggle('on', j === u)); } };
  E.resume = () => LYD.band(bk, key, tm.get(), (i, per) => { const j = i < 0 ? i + 4 * per : i; beats(Math.floor(j / per) % 4); if (i >= 0 && i % (4 * per) === 0) mark(Math.floor(i / (4 * per)) % nm.length); }); E.resume();
}
/* ---------- ferdig ---------- */
function finish() {
  E.done = 1; clearInterval(raf); LYD.chime(1); if (wl) wl.release().catch(() => {});
  if (!E.bonus) { S.n++; if (S.days[S.days.length - 1] !== T) S.days.push(T); S.days = S.days.slice(-60); save(); }
  const sn = TK.streakNow(), f = E.foc.it; $('#s').hidden = true; $('#h').hidden = false; setC('#E4432D', '#fff');
  $('#h').innerHTML = `<section class="hero" style="margin-top:18px"><h1>Ferdig for i dag</h1><p>+${E.xp} XP${sn.n ? ` · ${sn.n} ${sn.n === 1 ? 'dag' : 'dager'} på rad` : ''}. I dag fikk ${GI.PIL[f.p].n.toLowerCase()} mest tid. Neste gang blir det en annen pilar.</p></section>
${E.res.length ? `<section class="sm"><h2 class="sub">Lyntesten</h2>${E.res.map(x => `<div><p>${x.it.title(x.pc)}<br><small class="mut" style="font-weight:500">${x.it.sub}</small></p><span class="R${x.r}">${RT[x.r]}</span></div>`).join('')}</section>` : ''}
<div style="flex:1"></div><button class="btn" id="ok">Ferdig</button><button class="btn alt" id="sp">Spill ${SPD.SP[E.foc.it.p].n} · nivå ${SPILL.next(E.foc.it.p) + 1}</button><button class="btn alt" id="mo">Litt mer musikk · 4 min</button>`;
  $('#sp').onclick = () => { E = null; location.hash = f.p; };
  scrollTo(0, 0); $('#ok').onclick = () => location.href = TK.root;
  $('#mo').onclick = () => { E.done = 0; E.bonus = 1; LYD.ac(); wake(); $('#h').hidden = true; $('#s').hidden = false; lastT = performance.now(); raf = setInterval(tick, 100); part(3); };
}
window.GO = { S, save, rate, fig, figs, setC, wake, home, T, unwake: () => { if (wl) wl.release().catch(() => {}); }, busy: () => !!(E && !E.done) };
window.__G = { get E() { return E; }, S: () => S, test, focus };
})();
