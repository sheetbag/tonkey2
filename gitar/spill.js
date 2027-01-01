/* Gitarspillene: skjermer og flyt. Regelen er at du bare trykker når du bommer. */
(function () {
'use strict';
const $ = s => document.querySelector(s), { S, save, fig, figs, setC, T } = GO, { SP, STRN } = SPD, PK = Object.keys(GI.PIL);
S.sp = S.sp || {}; if (S.mic == null) S.mic = 1;
const of = p => S.sp[p] || (S.sp[p] = {}), rec = (p, i) => of(p)[i], stars = (p, i) => (rec(p, i) || {}).st || 0;
const free = () => { try { return !!JSON.parse(localStorage.getItem('formogfarge.v1')).set.open; } catch (e) { return false; } };
const open = (p, i) => i === 0 || free() || stars(p, i - 1) >= 2 || !!rec(p, i);
const sum = p => SP[p].lv.reduce((a, _, i) => a + stars(p, i), 0);
const next = p => { const n = SP[p].lv.length; for (let i = 0; i < n; i++) if (open(p, i) && stars(p, i) < 2) return i; for (let i = 0; i < n; i++) if (stars(p, i) < 3) return i; return n - 1; };
const st3 = n => `<span class="stars" role="img" aria-label="${n} av 3 stjerner">${'★'.repeat(n)}<span>${'★'.repeat(3 - n)}</span></span>`;
const fmt = x => x.toFixed(1).replace('.', ','), cap = s => s[0].toUpperCase() + s.slice(1);
const GLY = {
  tri: '<path d="M4 20l8-15 8 15z"/>', sk: '<path d="M4 5h5v5h5v5h6M15 20l5-5"/>', arp: '<circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="6" r="2.6"/><path d="M8 16l8-8"/>',
  sj: '<path d="M4 20v-5h5.300v-5h5.300V5H20v15z"/>', omv: '<path d="M8 20V5M4 9l4-4 4 4M16 4v15M12 15l4 4 4-4"/>'
};
const ICX = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', ICB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/* ---------- forsiden ---------- */
/* neste spill: det du har spilt minst i det siste, og så det du har færrest stjerner i */
function suggest() { const l = of('last'); return PK.slice().sort((a, b) => (l[a] || '') < (l[b] || '') ? -1 : (l[a] || '') > (l[b] || '') ? 1 : sum(a) - sum(b))[0]; }
function cards() {
  const sg = suggest();
  return `<section class="gl"><h2>Spill</h2>${PK.map(p => { const pl = GI.PIL[p], it = GI.IT.filter(x => x.p === p), k = it.filter(x => S.it[x.id] && S.it[x.id].s === 2).length;
    return `<a class="gm" href="#${p}"><span class="t" style="background:${pl.c};color:${pl.fg}"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLY[p]}</svg></span><span><b>${SP[p].n}</b><small>${pl.n} · ${k}/${it.length} sitter</small></span><span class="e">${p === sg ? '<span>Neste</span><br>' : ''}★ ${sum(p)}/${SP[p].lv.length * 3}</span></a>`; }).join('')}</section>`;
}
/* ---------- siden for ett spill ---------- */
function best(p, i) { const r = rec(p, i); if (!r || r.b == null) return ''; return p === 'sj' ? ` · rekord ${r.b} grep` : p === 'tri' ? ` · beste ${Math.round(r.b * 100)} %` : ` · beste ${fmt(r.b)} s per ${p === 'omv' ? 'form' : 'tone'}`; }
function page(p) {
  const G = SP[p], pl = GI.PIL[p], n = next(p); setC(pl.c, pl.fg); document.title = 'Tonkey · ' + G.n; $('#h').hidden = $('#s').hidden = true; const g = $('#g'); g.hidden = false; g.className = 'wrap';
  g.innerHTML = `<div class="tp"><button class="ico" id="gx" aria-label="Til Gitarøkta">${ICB}</button>Gitarøkta</div>
<section class="ph ${pl.fg === '#fff' ? '' : 'lt'}"><h1>${G.n}</h1><p>${G.d}</p><button class="btn" data-lv="${n}">${rec(p, n) ? 'Fortsett' : 'Spill'} · nivå ${n + 1}</button></section>
${G.run ? `<div class="sw" role="group" aria-label="Hvem teller?"><button data-m="1" aria-pressed="${!!S.mic}">Telefonen lytter</button><button data-m="0" aria-pressed="${!S.mic}">Jeg teller selv</button></div>` : ''}
<section class="lv">${G.lv.map((L, i) => `<button data-lv="${i}" ${open(p, i) ? '' : 'disabled'}><i>${i + 1}</i><span><b>${L.n}</b><small>${L.d}${best(p, i)}</small></span>${open(p, i) ? st3(stars(p, i)) : '<small>Låst</small>'}</button>`).join('')}</section>
<p class="mut" style="font-size:14px">To stjerner åpner neste nivå.</p>`;
  scrollTo(0, 0); $('#gx').onclick = () => location.hash = '';
  g.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => begin(p, +b.dataset.lv));
  g.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.mic = +b.dataset.m; save(); page(p); });
}

/* ---------- runden ---------- */
let R = null, tk = 0;
const later = (f, ms) => { const r = R; r.tm.push(setTimeout(() => { if (R === r && !r.pause) f(); }, ms)); };
const quiet = () => { LYD.stop(); LYD.unlisten(); if (R) { R.tm.forEach(clearTimeout); R.tm = []; R.clk = null; } };
async function begin(p, i) {
  LYD.ac(); GO.wake(); const L = SP[p].lv[i]; R = { p, i, L, k: 0, n: L.k || (p === 'sk' || p === 'arp' ? 5 : 1), res: [], tms: [], ids: {}, row: 0, sec: 0, t0: performance.now(), tm: [], mic: 0, note: '' };
  if (location.hash !== `#${p}/spill`) location.hash = `${p}/spill`;
  const g = $('#g'); g.className = 'wrap run';
  g.innerHTML = `<div class="gbar"><button class="ico" id="gx" aria-label="Avslutt runden">${ICX}</button><div class="dt" id="gd"></div><span id="gt"></span></div><div id="gb"></div>`; $('#gx').onclick = () => location.hash = p;
  if (SP[p].run && S.mic) { const r = R; $('#gb').innerHTML = '<div class="wt">Gi tilgang til mikrofonen, så hører telefonen hva du spiller.</div>'; const ok = await LYD.micOn(); if (R !== r) { if (!R) LYD.micOff(); return; } R.mic = ok ? 1 : 0; if (!ok) R.note = 'Fikk ikke tilgang til mikrofonen, så du teller selv denne runden.'; }
  clearInterval(tk); tk = setInterval(tick, 100); task();
}
const PLAY = { tri: triPlay, sk: runPlay, arp: runPlay, sj: stairPlay, omv: liftPlay };
function task(again) { dots(); if (!again) R.cur = null; PLAY[R.p](); }
function dots() { const d = $('#gd'); if (!d) return; d.innerHTML = R.p === 'sj' ? '' : Array.from({ length: R.n }, (_, j) => `<i class="${R.res[j] == null ? (j === R.k ? 'c' : '') : R.res[j] >= .9 ? 'f' : R.res[j] >= .5 ? 'h' : 'm'}"></i>`).join(''); }
function tick() { if (!R || R.pause) return; if (R.clk && $('#gt')) $('#gt').textContent = fmt(Math.max(0, (performance.now() - R.clk) / 1000)); if (R.hint) R.hint(); }
const mark = (id, ok) => { if (!id) return; const o = R.ids[id] || (R.ids[id] = [0, 0]); o[ok ? 0 : 1]++; };
function score(x) { R.res[R.k] = x; if (x >= .9) { R.row++; LYD.ok(R.row); } else R.row = 0; R.k++; }
const on = () => R.k >= R.n ? finish() : task();

/* 1. Nærmeste vei */
function triPlay() {
  const L = R.L, c = R.cur = R.cur || SPD.triTask(L), nm = c.path.map(f => f.name), N = nm.length, ss = c.ss === 't' ? 'G, B og lyse e' : 'D, G og B', f0 = c.path[0];
  $('#gt').textContent = ''; LYD.keys(1);
  $('#gb').innerHTML = `<h2 style="font-size:clamp(24px,7vw,30px)">Spill nærmeste treklang på ${ss}</h2><div class="chs">${nm.map(x => `<span>${x}</span>`).join('')}</div><div class="bt"><i></i><i></i><i></i><i></i></div><div class="pic">${fig(f0.n, `Start her: ${nm[0]}`)}</div><p class="l" id="gs" aria-live="polite">Finn startformen. Bandet teller inn straks.</p>`;
  const cs = document.querySelectorAll('.chs span'), bt = document.querySelectorAll('#gb .bt i'), bk = { st: R.i === 8 || R.i === 5 ? 'swing' : 'soul', ch: c.ch };
  later(() => {
    LYD.band(bk, c.key, L.bpm, (i, per) => {
      const bar = 4 * per, j = i < 0 ? i + bar : i; bt.forEach((x, k) => x.classList.toggle('on', k === Math.floor(j / per) % 4)); if (i < 0) { if (j === 0) $('#gs').textContent = `${L.bpm} bpm, ${L.lp} runder. Start på nytt fra samme form hver runde.`; return; }
      const b = Math.floor(i / bar); if (i % bar === 0) { if (b >= N * L.lp) return reveal(); cs.forEach((x, k) => x.classList.toggle('on', k === b % N)); $('#gt').textContent = `${Math.floor(b / N) + 1}/${L.lp}`; }
    });
  }, 4000);
  function reveal() {
    quiet(); const ms = new Set(), tie = c.path.some((f, i) => i && f.tie), lab = () => ms.size ? `${ms.size} bom. Videre` : 'Alle satt. Videre';
    $('#gb').innerHTML = `<h2 style="font-size:clamp(24px,7vw,30px)">Trykk på dem du bommet på</h2><div class="g4">${c.path.map((f, i) => fig(f.n, i ? f.name : f.name + ' · start', { H: N > 2 ? 30 : 58 }).replace('<figure', `<figure data-i="${i}"`)).join('')}</div>${tie ? `<p class="mut" style="font-size:14px;font-weight:600">${c.path.filter((f, i) => i && f.tie).map(f => f.name).filter((x, i, a) => a.indexOf(x) === i).join(' og ')} har to former som er like nære. Begge er riktige.</p>` : ''}<button class="btn" id="nx">${lab()}</button>`;
    document.querySelectorAll('#gb [data-i]').forEach(x => x.addEventListener('click', () => { const i = +x.dataset.i; if (!i) return; ms.has(i) ? ms.delete(i) : ms.add(i); x.classList.toggle('ms', ms.has(i)); $('#nx').textContent = lab(); }));
    $('#nx').onclick = () => { c.path.forEach((f, i) => i && mark(f.id, !ms.has(i))); R.hit = (R.hit || 0) + N - 1 - ms.size; R.tot = (R.tot || 0) + N - 1; score((N - 1 - ms.size) / (N - 1)); on(); };
  }
}

/* 2 og 3. Nedover og Koblingen */
function runPlay() {
  const L = R.L, c = R.cur = R.cur || L.f(), P = c.parts, seq = P.flatMap((p, pi) => p.n.map(x => Object.assign({ pi }, x))), s0 = seq[0], two = P.length > 1;
  const chips = k => two ? `<div class="chs" style="--n:${P.length}">${P.map((p, j) => `<span class="${j === k ? 'on' : ''}" style="font-size:${R.p === 'sk' ? 16 : 19}px">${p.chip}${c.one ? '' : p.dir > 0 ? ' ↑' : ' ↓'}</span>`).join('')}</div>` : '';
  const title = two ? (c.one ? c.sub : 'Spill i ett strekk') : P[0].name + (R.p === 'arp' ? (P[0].dir > 0 ? ' opp' : ' ned') : ''), sub = two ? '' : c.sub || (P[0].dir > 0 ? 'Nedenfra og opp' : 'Ovenfra og ned');
  const head = `<h2 style="${two ? 'font-size:26px' : ''}">${title}</h2>${sub ? `<p class="l">${cap(sub)}</p>` : ''}`, where = x => `${STRN[x.s]}, ${x.f ? x.f + '. bånd' : 'løs'}`;
  $('#gt').textContent = '0,0'; const allOf = k => c.one ? P.flatMap(p => p.n) : P[k].n;
  if (!R.mic) {
    $('#gb').innerHTML = `${head}${chips(0)}${R.note ? `<p class="mut" style="font-size:14px;font-weight:600">${R.note}</p>` : ''}<div class="wt"><span>Start på ${where(s0)}.<br>Trykk når siste tone er spilt.</span></div><button class="btn" id="nx">Ferdig spilt</button>`; R.note = ''; R.clk = performance.now();
    $('#nx').onclick = () => { const sec = (performance.now() - R.clk) / 1000; quiet(); $('#gt').textContent = fmt(sec); figs_(c);
      const done = ok => { R.tms.push(Math.max(.1, sec - 3) / seq.length); P.forEach(p => mark(p.id, ok)); score(ok ? (sec <= L.t * seq.length + 3 ? 1 : .67) : 0); on(); }; $('#no').onclick = () => done(false); $('#nx').onclick = () => done(true); };
    return;
  }
  let pos = 0, miss = 0, rs = 0, t0 = 0, lastT = performance.now(), lastBad = -1, hinted = -1, bp = {};
  const draw = m => {
    const k = seq[Math.min(pos, seq.length - 1)].pi, hit = seq.slice(0, pos).filter(x => c.one || x.pi === k), ring = pos < seq.length && (pos === 0 || hinted === pos) ? [seq[pos]] : [];
    $('#gb').innerHTML = `${head}${chips(k)}<div class="pic">${fig(hit, '', { gh: ring, all: allOf(k) })}</div><p class="l" id="gs" aria-live="polite">${m || (pos ? `${pos} av ${seq.length} toner` : `Start på ${where(s0)}.`)}</p><div class="two"><button class="btn alt" id="re">Fra toppen</button><button class="btn alt" id="hp">Hopp over tonen</button></div>`;
    $('#re').onclick = () => { pos = 0; miss = Math.max(miss, 1); rs = 0; R.clk = null; $('#gt').textContent = '0,0'; draw(); }; $('#hp').onclick = () => { bad(); hit_(); };
  };
  const bad = () => { miss++; bp[seq[pos].pi] = 1; };
  const hit_ = () => { if (!pos) { t0 = performance.now(); R.clk = t0; } pos++; rs = 0; lastBad = -1; lastT = performance.now(); if (pos >= seq.length) return end(); draw(); };
  const end = () => {
    const sec = (performance.now() - t0) / 1000, per = sec / (seq.length - 1), fast = per <= L.t; quiet(); R.hint = null; draw(); $('#gt').textContent = fmt(sec); R.tms.push(per);
    P.forEach((p, j) => mark(p.id, !bp[j])); const x = miss <= 1 ? (fast ? 1 : .67) : miss <= 3 ? .34 : 0;
    $('.two').remove(); $('#gs').innerHTML = `<b>${miss === 0 ? 'Rent spilt' : miss === 1 ? 'Én bom' : miss + ' bom'}, ${fmt(sec)} s.</b> ${miss > 1 ? 'Høyst én bom teller som satt.' : fast ? 'Raskt nok for full pott.' : `Full pott er under ${fmt(L.t * (seq.length - 1))} s.`}`; score(x); dots(); later(on, 2600);
  };
  R.hint = () => { if (pos && pos < seq.length && hinted !== pos && performance.now() - lastT > 5000) { hinted = pos; bad(); draw('Ringen viser neste tone.'); } };
  draw();
  LYD.listen((m, n, onset) => {
    if (pos >= seq.length) return; const pc = m % 12, w = seq[pos].m % 12, same = pos && seq[pos - 1].m % 12 === w;
    if (pc === w && (m === seq[pos].m ? n >= 2 : n >= 5 && !rs) && (!same || onset)) { hit_(); return true; } // oktavfeil godtas når tonen ligger stille
    if (!pos) { if (n === 4) { const g = $('#gs'); if (g) g.textContent = `Hører ${GI.nn(pc)}. Start på ${where(s0)}.`; } return; }
    if (n === 2 && pos > 1) { if (m === seq[rs].m) { rs++; if (rs === 3) { pos = 3; miss = 1; bp = { 0: 1 }; rs = 0; t0 = R.clk = performance.now() - 600; lastT = performance.now(); draw('Ny start fra toppen.'); return true; } } else if (m === seq[0].m) rs = 1; else if (!rs || pc !== seq[rs - 1].m % 12) rs = 0; }
    if (n === 5 && pc !== lastBad && !seq.slice(Math.max(0, pos - 3), pos).some(x => x.m % 12 === pc)) { lastBad = pc; if (!rs) bad(); const g = $('#gs'); if (g) g.textContent = `Hørte ${GI.nn(pc)}. Prøv neste tone igjen.`; }
  });
}
function figs_(c) { const P = c.parts, one = c.one || P.length === 1;
  $('#gb').innerHTML = `<h2 style="font-size:28px">Satt den?</h2><div class="pic">${one ? fig(P.flatMap(p => p.n), P.map(p => p.chip).join(' → '), { down: 1 }) : P.length > 2 ? '' : P.map(p => fig(p.n, p.chip, { H: 50 })).join('')}</div>${!one && P.length > 2 ? `<div class="g4">${P.map(p => fig(p.n, p.chip, { H: 30 })).join('')}</div>` : ''}<div class="two"><button class="btn no" id="no">Bommet</button><button class="btn" id="nx">Satt. Videre</button></div>`;
  if (!one && P.length > 2) $('#gb .pic').remove(); }

/* 4. Tempotrappa */
const HJ = '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.200-8-11.200A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 8 2.800C20 15.800 12 21 12 21z"/></svg>';
function stairPlay() {
  const L = R.L, z = R.z = R.z || { nx: L.f(), q: [], idx: -1, ok: 0, life: 3, back: [] }, per = 2 * L.b, bpmOf = k => 50 + 15 * Math.floor(Math.max(0, k) / 8), str = c => c.rs ? 'A-strengen' : 'dyp E';
  const pull = () => { const b = z.back.findIndex(x => x.at <= z.idx + 1); return b >= 0 ? z.back.splice(b, 1)[0].c : z.nx(); };
  if (!z.next) z.next = z.nx(); z.prev = z.cur && z.cur.bad ? z.cur : null; if (z.cur && !z.cur.bad && z.idx >= 0) { z.next = z.cur; z.idx--; } z.cur = null;
  $('#gb').innerHTML = `<div class="nx"><span class="hj" id="hj"></span><span id="tp"></span></div><div class="big" aria-live="off"><span id="cs">Gjør deg klar</span><strong id="cn">…</strong></div><div class="nx"><span><small>Neste</small> <span id="cx"></span></span><small id="cxs"></small></div><div class="bt" style="grid-template-columns:repeat(${L.b},1fr)">${'<i></i>'.repeat(L.b)}</div><div class="pic" id="cf"></div><button class="btn no" id="no">Bommet</button>`;
  const bt = document.querySelectorAll('#gb .bt i'), life = () => $('#hj').innerHTML = [0, 1, 2].map(j => HJ.replace('<svg', `<svg class="${j < z.life ? '' : 'x'}"`)).join(''), showN = () => { $('#cx').textContent = z.next.name; $('#cxs').textContent = str(z.next); };
  const head = () => { const k = Math.max(0, z.idx); $('#tp').textContent = `Trinn ${Math.floor(k / 8) + 1} · ${bpmOf(k)} bpm`; $('#gt').textContent = z.ok; };
  const wait = '<div class="wt">Ta grepet. Fasiten kommer.</div>'; $('#cf').innerHTML = '<div class="wt">Spill ett grep per runde av prikkene. Trykk bare når du bommer.</div>'; life(); showN(); head(); let at = 0;
  const settle = c => { if (c && !c.bad && !c.done) { c.done = 1; z.ok++; mark(c.id, true); } };
  LYD.groove(bpmOf(z.idx + 1), i => {
    if (i < 8) { bt.forEach((x, k) => x.classList.toggle('on', k === Math.floor(i / 2) % L.b)); return; } const j = i - 8, h = j % per; at = h; bt.forEach((x, k) => x.classList.toggle('on', k === Math.floor(h / 2)));
    if (h === 0) {
      if (z.prev) settle(z.prev); z.prev = z.cur; z.idx++; if (z.idx >= 64) { settle(z.prev); return finish(); }
      z.cur = Object.assign({}, z.next); z.next = pull(); const up = z.idx && z.idx % 8 === 0; if (up) { LYD.bpm(bpmOf(z.idx)); LYD.ok(z.idx / 8 + 2); const t = $('#tp'); t.className = ''; void t.offsetWidth; t.className = 'pop'; }
      $('#cn').textContent = z.cur.name; $('#cs').textContent = `Grunntone på ${str(z.cur)}`; $('#cf').innerHTML = wait; showN(); head();
    } else if (h === per / 2) { $('#cf').innerHTML = fig(z.cur.n, ''); figs[$('#cf figure').dataset.f].mute = 1; } else if (h === Math.min(3, per / 2 - 1) && z.prev) { settle(z.prev); z.prev = null; head(); }
  });
  $('#no').onclick = () => { const c = at < 2 && z.prev ? z.prev : z.cur; if (!c || c.bad || c.done) return; c.bad = 1; z.life--; mark(c.id, false); const { bad, ...cl } = c; z.back.push({ c: cl, at: z.idx + 3 }); LYD.bad(); life(); const w = $('#cn'); w.style.opacity = .4; setTimeout(() => w.style.opacity = '', 500); if (!z.life) finish(); };
}

/* 5. Heisen */
function liftPlay() {
  const L = R.L, c = R.cur = R.cur || { f: L.f(), j: 0, bad: {}, t: [] }, F = c.f, B = ['Grunntonen', 'Tersen', 'Kvinten', 'Septimen'];
  const ms = F.map(f => SPD.mean(f.n)), lo = Math.min(...ms) - 1, hi = Math.max(...ms) + 1, y = m => 92 - (m - lo) / (hi - lo) * 84, AR = { opp: ' ↑', ned: ' ↓', 'nær': '', farge: '' };
  const draw = () => {
    const f = F[c.j], n = F[c.j + 1], last = !n, seen = [...new Set(F.slice(0, c.j + 1).map(x => Math.round(SPD.mean(x.n) * 4) / 4))];
    const ask = last ? 'Framme!' : n.dir === 'opp' ? 'Neste form opp' : n.dir === 'ned' ? 'Neste form ned' : n.dir === 'farge' ? `Gjør den om til ${n.name}` : `Nærmeste ${n.name}`, hint = last ? 'Satt den siste?' : L.h ? `${B[n.inv]} i bunnen` : n.dir === 'farge' ? 'Flytt bare én tone' : n.dir === 'nær' ? 'Bli i samme område' : `Fortsatt ${n.name}`;
    $('#gb').innerHTML = `<div class="big"><span>${hint}</span><strong style="font-size:clamp(30px,9.500vw,42px)">${ask}${last ? '' : AR[n.dir]}</strong></div><div class="hs"><div class="sh" aria-hidden="true">${seen.map(m => `<u class="k" style="top:${y(m)}%"></u>`).join('')}<u class="on" style="top:${y(ms[c.j])}%">${Math.min(...f.n.map(x => x.f))}</u></div><div class="pic">${fig(f.n, `${c.j ? 'Fasit' : 'Du starter her'}: ${f.name}`)}</div></div><div class="two"><button class="btn no" id="no" ${c.j ? '' : 'disabled'} aria-pressed="false">Bommet</button><button class="btn" id="nx">${last ? 'Videre' : 'Vis neste'}</button></div>`;
    const no = $('#no'); no.onclick = () => { c.bad[c.j] = !c.bad[c.j]; no.textContent = c.bad[c.j] ? 'Bommet ✓' : 'Bommet'; no.setAttribute('aria-pressed', String(!!c.bad[c.j])); no.style.boxShadow = c.bad[c.j] ? 'inset 0 0 0 3px #E4432D' : ''; };
    R.clk = last ? null : performance.now();
    $('#nx').onclick = () => { if (!last) { c.t.push((performance.now() - R.clk) / 1000); c.j++; draw(); LYD.strum(F[c.j].n); return; }
      const N = F.length - 1, b = Object.values(c.bad).filter(Boolean).length; F.forEach((x, j) => { if (j && GI.IT.some(i => i.id === x.id)) mark(x.id, !c.bad[j]); }); R.hit = (R.hit || 0) + N - b; R.tot = (R.tot || 0) + N; R.tms.push(...c.t); score((N - b) / N); on(); };
  };
  draw();
}

/* ---------- resultat ---------- */
function finish() {
  const { p, i, L } = R, G = SP[p], avg = R.tms.length ? R.tms.reduce((a, b) => a + b, 0) / R.tms.length : 0, acc = R.res.length ? R.res.reduce((a, b) => a + b, 0) / R.res.length : 0, old = rec(p, i) || { st: 0 }; let st, n, unit, b, msg, better;
  if (p === 'sj') { const z = R.z, k = z.ok; st = k >= 32 ? 3 : k >= 16 ? 2 : k >= 8 ? 1 : 0; n = k; unit = 'grep satt'; b = k; better = k > (old.b || 0); msg = st === 3 ? `Du kom til trinn ${Math.floor(z.idx / 8) + 1}. Sterkt.` : st === 2 ? '32 grep gir tre stjerner.' : st === 1 ? '16 grep åpner neste nivå.' : 'Ta en runde til. 8 grep gir første stjerne.'; }
  else if (p === 'tri') { const a = R.hit / R.tot; st = a >= .9 ? 3 : a >= .7 ? 2 : a >= .45 ? 1 : 0; n = `${R.hit}/${R.tot}`; unit = 'former satt'; b = a; better = a > (old.b || 0); msg = st === 3 ? 'Du finner veien.' : st === 2 ? 'Neste nivå er åpent. 90 % gir tre stjerner.' : '70 % åpner neste nivå.'; }
  else { const a = p === 'omv' ? R.hit / R.tot : acc, fast = avg <= L.t; st = p === 'omv' ? (a >= .9 && fast ? 3 : a >= .7 ? 2 : a >= .45 ? 1 : 0) : a >= .9 ? 3 : a >= .6 ? 2 : a >= .35 ? 1 : 0; n = fmt(avg); unit = p === 'omv' ? 's per form' : 's per tone'; const good = a >= (p === 'omv' ? .7 : .6); b = good ? Math.min(avg, old.b == null ? 99 : old.b) : old.b; better = good && avg < (old.b == null ? 99 : old.b); msg = st === 3 ? 'Rent og raskt.' : st === 2 ? (fast ? 'Neste nivå er åpent. Nesten feilfritt gir tre stjerner.' : `Neste nivå er åpent. Tre stjerner krever under ${fmt(L.t)} s.`) : 'Ta det roligere. Det viktigste er at det sitter.'; }
  const nr = better && old.b != null; if (p === 'sj' || p === 'tri') b = Math.max(b, old.b || 0);
  of(p)[i] = { st: Math.max(old.st, st), n: (old.n || 0) + 1 }; if (b != null) of(p)[i].b = b; of('last')[p] = T;
  Object.entries(R.ids).forEach(([id, [o, x]]) => GO.rate(id, x ? (x >= o ? 0 : 1) : 2)); save();
  const sec = Math.min(600, (performance.now() - R.t0) / 1000 - (R.away || 0)), xp = 5 * st + Math.round(sec / 60 * 5); TK.addTime(sec, xp);
  const nx = i + 1 < G.lv.length && open(p, i + 1); stop(); const g = $('#g'); g.className = 'wrap';
  g.innerHTML = `<div class="res"><p class="mut">${G.n} · nivå ${i + 1} · ${L.n}</p><div class="n">${n}</div><p>${unit}</p><div class="pop">${st3(st)}</div>${nr ? '<span class="rk">Ny rekord</span>' : ''}<p>${msg}</p><p class="mut" style="font-size:15px">+${xp} XP</p></div>${nx ? '<button class="btn" id="n1">Neste nivå</button>' : ''}<button class="btn ${nx ? 'alt' : ''}" id="n2">Prøv igjen</button><button class="btn alt" id="n3">Tilbake til nivåene</button>`;
  LYD.chime(st >= 2); if (nx) $('#n1').onclick = () => begin(p, i + 1); $('#n2').onclick = () => begin(p, i); $('#n3').onclick = () => location.hash = p;
}
function stop() { quiet(); clearInterval(tk); LYD.micOff(); GO.unwake(); R = null; }
/* låst skjerm eller bytte av app: stå stille, og ta oppgaven på nytt */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !R || R.pause) return; quiet(); R.hint = null; R.pause = 1; const r = R, t = performance.now(), d = document.createElement('div'); d.className = 'ov pz'; d.id = 'gp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Pause');
  d.innerHTML = '<h1>Pause</h1><p>Du tar den siste oppgaven på nytt.</p><button class="btn">Fortsett</button><button class="btn alt">Avslutt runden</button>'; document.body.appendChild(d);
  const [a, b] = d.querySelectorAll('button'); a.onclick = () => { d.remove(); if (R !== r) return; LYD.ac(); GO.wake(); R.pause = 0; R.away = (R.away || 0) + (performance.now() - t); task(1); }; b.onclick = () => { d.remove(); location.hash = r.p; };
});

/* ---------- adresse: # = forsiden, #tri = spillet, #tri/spill = runden ---------- */
function route() {
  const [p, run] = location.hash.slice(1).split('/'); if (run && R && R.p === p) return; const d = $('#gp'); if (d) d.remove(); if (R) stop();
  if (run && SP[p]) return history.replaceState(null, '', '#' + p), page(p); if (GO.busy()) return; if (SP[p]) page(p); else GO.home();
}
addEventListener('hashchange', route);
window.SPILL = { cards, next, sum, max: PK.length * 30, get R() { return R; } };
route();
})();
