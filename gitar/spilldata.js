/* Gitarspillene: nivåer og oppgaver. Ett spill per pilar, ti nivåer i hvert. Ren logikk, ingen skjerm. */
(function () {
'use strict';
const { TU, Q, IT, stack, place, keysFor, chord, nn } = GI;
const rnd = a => a[Math.floor(Math.random() * a.length)], shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const by = id => IT.find(x => x.id === id), mod = x => ((x % 12) + 12) % 12, NAT = [0, 2, 4, 5, 7, 9, 11], ALL = Array.from({ length: 12 }, (_, i) => i);
const STRN = ['dype E-strengen', 'A-strengen', 'D-strengen', 'G-strengen', 'B-strengen', 'lyse e-strengen'];
const mean = n => n.reduce((a, x) => a + x.f, 0) / n.length, dist = (a, b) => a.reduce((t, x, j) => t + Math.abs(x.f - b[j].f), 0);
/* alle omvendinger av en akkord på et strengesett, nedenfra og opp */
const SS = { t: [3, 4, 5], m: [2, 3, 4], f: [2, 3, 4, 5] };
function forms(q, ss, pc, lo = 1, hi = 15) {
  const out = {}; Q[q].forEach((_, inv) => { const f = stack(Q[q], inv, SS[ss], ss === 'f'); [-12, 0, 12].forEach(o => { const n = f(mod(pc - TU[0]) + o, 0); if (n.every(x => x.f >= lo && x.f <= hi)) out[n.map(x => x.f).join()] = { n, inv, q, pc, name: chord(pc, q), id: ss === 'f' ? `omv:${q}:${inv}` : `tri:${q}:${ss}:${inv}` }; }); });
  return Object.values(out).sort((a, b) => mean(a.n) - mean(b.n));
}
/* nærmeste form: færrest bånd å flytte til sammen. tie = flere er like nære */
function nearest(from, q, ss, pc) {
  const c = forms(q, ss, pc, 0).map(f => ({ f, d: dist(f.n, from.n) })).sort((a, b) => a.d - b.d || Math.abs(mean(a.f.n) - 6) - Math.abs(mean(b.f.n) - 6));
  return Object.assign({}, c[0].f, { tie: c[1] && c[1].d === c[0].d ? c[1].f : null });
}
function path(key, ch, ss) {
  const st = forms(ch[0][1], ss, mod(key + ch[0][0])).filter(f => mean(f.n) >= 3 && mean(f.n) <= 11), out = [rnd(st)];
  ch.slice(1).forEach(([d, q]) => out.push(nearest(out[out.length - 1], q, ss, mod(key + d)))); return out;
}

/* ---------- løp: toner i rekkefølge, i én eller flere deler ---------- */
function part(id, pc, dir, lo = -1, hi = 99, whole = 1) {
  const it = by(id), p = place(it, pc), rs = it.an[0] === 'E' ? 0 : 1, root = TU[rs] + p.r;
  let n = p.n.map(x => Object.assign({ m: TU[x.s] + x.f }, x)).filter(x => x.m - root >= lo && x.m - root <= hi).sort((a, b) => a.m - b.m); if (dir < 0) n.reverse();
  return { id: whole ? id : null, pc, r: p.r, rs, dir, n, name: it.p === 'sk' ? it.title(pc) : chord(pc, it.q), chip: it.p === 'sk' ? it.title(pc) : chord(pc, it.q) };
}
const okKey = (ids, near) => ALL.filter(k => { const r = ids.map(([id, d]) => { const p = place(by(id), mod(k + d)); return p && p.r; }); return r.every(x => x != null) && (!near || Math.max(...r) - Math.min(...r) <= near); });
const DEGN = { 16: 'tersen', 19: 'kvinten', 21: 'seksten', 23: 'septimen' };
const SKR = {
  full: id => () => { const k = rnd(keysFor(by(id))); return { parts: [part(id, k, -1)] }; },
  okt: () => { const k = rnd(keysFor(by('sk:dur:0'))), p = part('sk:dur:0', k, -1, 12, 24, 0); return { parts: [p], sub: 'Én oktav ned' }; },
  fra: () => { const k = rnd(keysFor(by('sk:dur:0'))), t = rnd([16, 19, 21, 23]), p = part('sk:dur:0', k, -1, 0, t, 0); return { parts: [p], sub: `Start på ${DEGN[t]}` }; },
  bytt: () => { const k = rnd(okKey([['sk:dur:0', 0], ['sk:moll:0', 0]], 1)), a = part('sk:dur:0', k, -1, 12, 24, 0), b = part('sk:moll:0', k, -1, 0, 11, 0); return { parts: [a, b], sub: 'Dur ned til oktaven, så moll resten av veien', one: 1 }; }
};
const arp = (L, near) => () => { const k = rnd(okKey(L, near)); return { parts: L.map(([id, d, dir]) => part(id, mod(k + d), dir)) }; };
const pick = (...f) => () => rnd(f)();
const A = (q, rs) => `arp:${q}:${rs}`;
const IIVI = [[A('m7', 0), 2, 1], [A('7', 1), 7, -1], [A('maj7', 0), 0, 1]], MIIVI = [[A('m7b5', 0), 2, 1], [A('7', 1), 7, -1], [A('m7', 0), 0, 1]];

/* ---------- trappa: strøm av grep ---------- */
const sj = (q, rs, pc) => ({ id: `sj:${q}:${rs}`, q, rs, pc, name: chord(pc, q), n: (place(by(`sj:${q}:${rs}`), pc) || {}).n });
const pool = (qs, rss, pcs) => { let last = ''; return () => { for (;;) { const c = sj(rnd(qs), rnd(rss), rnd(pcs)); if (c.n && c.name !== last) { last = c.name; return c; } } }; };
const prog = (...P) => () => { let q = [], lk = -1; return () => { if (!q.length) { let c; do { const k = rnd(ALL.filter(x => x !== lk)); lk = k; c = rnd(P).map(([d, t, rs]) => sj(t, rs, mod(k + d))); } while (c.some(x => !x.n)); q = c; } return q.shift(); }; };
const P251 = [[[2, 'm7', 1], [7, '7', 0], [0, 'maj7', 1]], [[2, 'm7', 0], [7, '7', 1], [0, 'maj7', 0]]], M251 = [[[2, 'm7b5', 1], [7, '7', 0], [0, 'm7', 1]], [[2, 'm7b5', 0], [7, '7', 1], [0, 'm7', 0]]], TURN = [[[0, 'maj7', 1], [9, 'm7', 0], [2, 'm7', 1], [7, '7', 0]]];
const C3 = ['maj7', '7', 'm7'], C4 = [...C3, 'm7b5'];

/* ---------- heisen: etasjer på de fire lyse strengene ---------- */
const DIR = { opp: 'Én form opp', ned: 'Én form ned' };
function ride(q, mode) {
  const pc = rnd(ALL), F = forms(q, 'f', pc, 0), a = Math.floor(Math.random() * (F.length - 3)), fl = F.slice(a, a + 4), up = fl.slice(1).map(f => Object.assign({ dir: 'opp' }, f)), dn = fl.slice(0, 3).reverse().map(f => Object.assign({ dir: 'ned' }, f));
  if (mode === 'ned') return [fl[3], ...dn];
  if (mode === 'begge') return [fl[0], ...up, ...dn];
  if (mode === 'farge') { const to = fl.map(f => forms('7', 'f', pc, 0).filter(x => x.inv === f.inv).sort((x, y) => dist(x.n, f.n) - dist(y.n, f.n))[0]); return [fl[0], ...up, Object.assign({ dir: 'farge' }, to[3]), ...to.slice(0, 3).reverse().map(f => Object.assign({ dir: 'ned' }, f))]; }
  return [fl[0], ...up];
}
const near = ch => () => path(rnd(ALL), ch, 'f').map((f, i) => i ? Object.assign({ dir: 'nær' }, f) : f);
const N251 = near([[2, 'm7'], [7, '7'], [0, 'maj7'], [5, 'maj7']]), N251m = near([[2, 'm7b5'], [7, '7'], [0, 'm7'], [5, 'm7']]);

const M = 'maj', m = 'min';
const DIAT = [[0, M], [2, m], [4, m], [5, M], [7, M], [9, m]];
const SP = {
  tri: { n: 'Nærmeste vei', d: 'Bandet spiller. Du får første treklang, og finner den nærmeste formen for hver akkord som kommer.', lv: [
    { n: 'To akkorder', d: 'I–IV på de tre lyse strengene', ch: [[0, M], [5, M]], ss: 't', bpm: 60, lp: 3, k: 5, easy: 1 },
    { n: 'Tre akkorder', d: 'I–IV–V på de tre lyse', ch: [[0, M], [5, M], [7, M]], ss: 't', bpm: 60, lp: 2, k: 4, easy: 1 },
    { n: 'Moll blir med', d: 'I–vi–IV–V', ch: [[0, M], [9, m], [5, M], [7, M]], ss: 't', bpm: 66, lp: 2, k: 3, easy: 1 },
    { n: 'Moll hjemme', d: 'i–♭VI–♭III–♭VII', ch: [[0, m], [8, M], [3, M], [10, M]], ss: 't', bpm: 66, lp: 2, k: 3 },
    { n: 'Soulgangen', d: 'I–iii–IV–iv, med mollfireren', ch: [[0, M], [4, m], [5, M], [5, m]], ss: 't', bpm: 72, lp: 2, k: 3 },
    { n: 'ii–V–I–vi', d: 'Jazzrunden med treklanger', ch: [[2, m], [7, M], [0, M], [9, m]], ss: 't', bpm: 76, lp: 2, k: 3 },
    { n: 'Midtstrengene', d: 'I–IV–V på D, G og B', ch: [[0, M], [5, M], [7, M]], ss: 'm', bpm: 60, lp: 2, k: 4 },
    { n: 'Midten med moll', d: 'I–vi–ii–V på D, G og B', ch: [[0, M], [9, m], [2, m], [7, M]], ss: 'm', bpm: 72, lp: 2, k: 3 },
    { n: 'Opp i fart', d: 'ii–V–I–vi i 104 bpm', ch: [[2, m], [7, M], [0, M], [9, m]], ss: 't', bpm: 104, lp: 2, k: 4 },
    { n: 'Fri ferdsel', d: 'Fire tilfeldige akkorder, begge strengesett', free: 1, bpm: 88, lp: 2, k: 4 }] },
  sk: { n: 'Nedover', d: 'Spill skalaen nedenfra? Nei, ovenfra. Én tone om gangen, helt ned til grunntonen.', run: 1, lv: [
    { n: 'Øverste oktav', d: 'Dur, én oktav ned', f: SKR.okt, t: .8 }, { n: 'Pentaton', d: 'Mollpentaton, to oktaver', f: SKR.full('sk:mollpentaton:0'), t: .75 },
    { n: 'Hele dur', d: 'To oktaver fra lyse e til dyp E', f: SKR.full('sk:dur:0'), t: .75 }, { n: 'Hele moll', d: 'To oktaver naturlig moll', f: SKR.full('sk:moll:0'), t: .75 },
    { n: 'Dur fra A-strengen', d: 'Fra kvinten på lyse e til A-strengen', f: SKR.full('sk:dur:1'), t: .7 }, { n: 'Et annet trinn', d: 'Dur, men du starter på 3, 5, 6 eller 7', f: SKR.fra, t: .8 },
    { n: 'Dorisk', d: 'Moll med stor sekst, begge former', f: pick(SKR.full('sk:dorisk:0'), SKR.full('sk:dorisk:1')), t: .65 }, { n: 'Dur blir moll', d: 'Bytt skala når du passerer oktaven', f: SKR.bytt, t: .75 },
    { n: 'Miksolydisk', d: 'Dur med liten septim', f: SKR.full('sk:miksolydisk:0'), t: .6 }, { n: 'Fri skala', d: 'Alt om hverandre, raskere', f: pick(...IT.filter(x => x.p === 'sk').map(x => SKR.full(x.id)), SKR.bytt, SKR.fra), t: .5 }] },
  arp: { n: 'Koblingen', d: 'Spill arpeggioene tone for tone, og koble dem sammen uten å stoppe.', run: 1, lv: [
    { n: 'Maj7 fra dyp E', d: 'To oktaver opp', f: arp([[A('maj7', 0), 0, 1]]), t: .8 }, { n: 'Maj7 fra A', d: 'Opp fra A-strengen', f: arp([[A('maj7', 1), 0, 1]]), t: .8 },
    { n: 'Maj7 ned', d: 'Begge former, ovenfra', f: pick(arp([[A('maj7', 0), 0, -1]]), arp([[A('maj7', 1), 0, -1]])), t: .8 },
    { n: 'm7 og 7', d: 'Begge former, opp eller ned', f: pick(...['m7', '7'].flatMap(q => [0, 1].flatMap(r => [1, -1].map(d => arp([[A(q, r), 0, d]]))))), t: .75 },
    { n: 'Opp den ene, ned den andre', d: 'Samme akkord: opp E-formen, ned A-formen', f: arp([[A('maj7', 0), 0, 1], [A('maj7', 1), 0, -1]]), t: .8 },
    { n: 'I til IV', d: 'Maj7 opp, maj7 ned i samme posisjon', f: arp([[A('maj7', 0), 0, 1], [A('maj7', 1), 5, -1]], 2), t: .75 },
    { n: 'ii til V', d: 'm7 opp, 7 ned i samme posisjon', f: arp(IIVI.slice(0, 2), 2), t: .75 }, { n: 'ii–V–I', d: 'Opp, ned, opp. Tre akkorder i ett', f: arp(IIVI, 3), t: .75, k: 4 },
    { n: 'iiø–V–i', d: 'Det samme i moll, med m7♭5', f: arp(MIIVI, 3), t: .75, k: 4 }, { n: 'Fri kobling', d: 'Alt om hverandre, raskere', f: pick(arp(IIVI, 3), arp(MIIVI, 3), arp([[A('maj7', 0), 0, 1], [A('maj7', 1), 5, -1]], 2), arp([[A('m7b5', 1), 0, 1]]), arp([[A('m7', 1), 0, -1]])), t: .6 }] },
  sj: { n: 'Tempotrappa', d: 'Ett grep per takt. Etter åtte grep går tempoet opp 15 bpm. Du har tre liv.', lv: [
    { n: 'A-strengen', d: 'maj7, 7 og m7, bare hele toner', f: () => pool(C3, [1], NAT), b: 4 }, { n: 'Dype E', d: 'De samme fargene fra dyp E', f: () => pool(C3, [0], NAT), b: 4 },
    { n: 'Begge strenger', d: 'Grunntonen hopper mellom E og A', f: () => pool(C3, [0, 1], NAT), b: 4 }, { n: 'Alle tonearter', d: 'Nå også med ♯ og ♭', f: () => pool(C3, [0, 1], ALL), b: 4 },
    { n: 'ii–V–I', d: 'Jazzens viktigste rekke, i nye tonearter', f: prog(...P251), b: 4 }, { n: 'm7♭5 blir med', d: 'Alle fire farger', f: () => pool(C4, [0, 1], ALL), b: 4 },
    { n: 'iiø–V–i', d: 'ii–V–I i moll', f: prog(...M251), b: 4 }, { n: 'Turnaround', d: 'Imaj7–vi7–ii7–V7', f: prog(...TURN), b: 4 },
    { n: 'To slag', d: 'ii–V–I med bare to slag per grep', f: prog(...P251), b: 2 }, { n: 'Fri trapp', d: 'Alt, med to slag per grep', f: prog(...P251, ...M251, ...TURN), b: 2 }] },
  omv: { n: 'Heisen', d: 'Ta samme akkord opp og ned halsen, én omvending om gangen, på de fire lyse strengene.', lv: [
    { n: 'Maj7 opp', d: 'Tre etasjer opp, med hint', f: () => ride('maj7'), h: 1, t: 7, k: 3 }, { n: 'Maj7 opp og ned', d: 'Helt opp og tilbake', f: () => ride('maj7', 'begge'), h: 1, t: 6, k: 2 },
    { n: 'm7 opp', d: 'Samme tur i moll', f: () => ride('m7'), h: 1, t: 7, k: 3 }, { n: '7 opp', d: 'Samme tur med liten septim', f: () => ride('7'), h: 1, t: 7, k: 3 },
    { n: 'Uten hint', d: 'Tre farger, opp eller ned', f: () => ride(rnd(C3), rnd(['opp', 'ned'])), t: 6, k: 4 }, { n: 'Bytt farge på toppen', d: 'Opp som maj7, ned som 7', f: () => ride('maj7', 'farge'), t: 6, k: 2 },
    { n: 'm7♭5', d: 'Den mørke heisen', f: () => ride('m7b5'), h: 1, t: 8, k: 3 }, { n: 'Samme etasje', d: 'ii–V–I–IV med nærmeste omvending', f: N251, t: 7, k: 3 },
    { n: 'Samme etasje i moll', d: 'iiø–V–i–iv med nærmeste omvending', f: N251m, t: 7, k: 3 }, { n: 'Fri heis', d: 'Alt om hverandre, raskere', f: pick(N251, N251m, () => ride(rnd(C4), rnd(['opp', 'ned', 'begge']))), t: 4.5, k: 4 }] }
};
SP.sk.d = 'Spill skalaen ovenfra og ned til grunntonen. Brettet fylles etter hvert som du treffer.';
function triTask(L) {
  const ss = L.free ? rnd(['t', 'm']) : L.ss; let ch = L.ch; if (L.free) { ch = [rnd(DIAT)]; while (ch.length < 4) { const c = rnd(DIAT); if (c !== ch[ch.length - 1]) ch.push(c); } }
  const key = rnd(L.easy ? [0, 7, 2, 9, 4, 5, 10] : ALL); return { key, ch, ss, path: path(key, ch, ss) };
}
window.SPD = { SP, triTask, forms, nearest, path, shuf, rnd, STRN, DIR, dist, mean };
})();
