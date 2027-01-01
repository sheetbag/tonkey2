/* Gitarøkta: stoffet. Alle former regnes ut fra intervaller, så fasiten følger tonearten. */
(function () {
'use strict';
const TU = [40, 45, 50, 55, 59, 64];
const MAJ = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const MIN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
let useH = 0; try { useH = !!JSON.parse(localStorage.getItem('formogfarge.v1')).set.h; } catch (e) {}
const nn = (pc, minor) => { const n = (minor ? MIN : MAJ)[((pc % 12) + 12) % 12]; return useH ? (n === 'B' ? 'H' : n === 'B♭' ? 'B' : n) : n; };

const Q = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], maj7: [0, 4, 7, 11], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10] };
const SUF = { maj: '', min: 'm', dim: 'dim', maj7: 'maj7', 7: '7', m7: 'm7', m7b5: 'm7♭5' };
const isMin = q => ['min', 'm7', 'm7b5', 'dim'].includes(q);
const chord = (pc, q) => nn(pc, isMin(q)) + SUF[q];
const INV = ['grunnstilling', '1. omvending', '2. omvending', '3. omvending'];

/* ankergrep: bånd relativt til grunntonen r på E- eller A-strengen */
const X = null;
const AN = {
  Emaj: [0, 2, 2, 1, 0, 0], Emin: [0, 2, 2, 0, 0, 0], Amaj: [X, 0, 2, 2, 2, 0], Amin: [X, 0, 2, 2, 1, 0],
  Cmaj: [X, 0, -1, -3, -2, -3], Cmin: [X, 0, -2, -3, -2, X],
  Emaj7: [0, X, 1, 1, 0, X], E7: [0, X, 0, 1, 0, X], Em7: [0, X, 0, 0, 0, X], Em7b5: [0, X, 0, 0, -1, X],
  Amaj7: [X, 0, 2, 1, 2, 0], A7: [X, 0, 2, 0, 2, 0], Am7: [X, 0, 2, 0, 1, 0], Am7b5: [X, 0, 1, 0, 1, X],
  Cmaj7: [X, 0, -1, -3, -3, -3], C7: [X, 0, -1, 0, -2, X], Cm7: [X, 0, -2, 0, -2, X]
};
const rootStr = a => a[0] === 'E' ? 0 : 1;
const AWORD = { E: 'E-formen (grunntone på dyp E)', A: 'A-formen (grunntone på A-strengen)', C: 'C-formen (som åpen C)' };
const fromRel = (rel, r, root) => rel.map((x, s) => x == null ? null : { s, f: r + x, iv: (((TU[s] + r + x - root) % 12) + 12) % 12 }).filter(Boolean);

/* tett eller drop 2 på gitte strenger, i den oktaven som ligger nærmest ankeret */
function stack(iv, inv, strs, drop2) {
  let st;
  if (!drop2) st = iv.map((_, k) => iv[(k + inv) % 3] + (k + inv >= 3 ? 12 : 0));
  else { const [R, t, k, s] = iv; st = [[R, k, s, t + 12], [t, s, 12, k + 12], [k, 12, t + 12, s + 12], [s, t + 12, k + 12, 24]][inv]; }
  return (r, rs) => {
    const root = TU[rs] + r; let best = null;
    for (let o = -24; o <= 24; o += 12) {
      const n = st.map((x, j) => ({ s: strs[j], f: root + o + x - TU[strs[j]], iv: x % 12 })), d = Math.abs(n.reduce((a, x) => a + x.f, 0) / n.length - r);
      if (!best || d < best.d) best = { n, d };
    }
    return best.n;
  };
}
/* skala/arpeggio i én posisjon: fire bånd, og strekk til nabobåndet der en tone ellers mangler */
function run(deg, rs, minorish, ext) {
  const top = rs === 0 ? 24 : 19;
  return r => {
    const lo = minorish ? r : r - 1, hi = lo + 3, out = [];
    for (let p = 0; p <= top; p++) {
      if (!deg.includes(p % 12)) continue;
      const m = TU[rs] + r + p, at = f0 => { for (let s = rs; s < 6; s++) if (m - TU[s] === f0) return s; return -1; };
      let hit = null;
      for (let s = rs; s < 6; s++) { const f = m - TU[s]; if (f >= lo && f <= hi) { hit = { s, f }; break; } }
      if (!hit) { for (const f of ext === 'hi' ? [hi + 1, lo - 1] : [lo - 1, hi + 1]) { const s = at(f); if (s >= 0) { hit = { s, f }; break; } } }
      out.push(Object.assign(hit, { iv: p % 12 }));
    }
    return out;
  };
}

const PIL = {
  tri: { n: 'Treklanger', c: '#E4432D', fg: '#fff' }, sk: { n: 'Skalaer', c: '#F1BF1C', fg: '#17161A' },
  arp: { n: 'Arpeggioer', c: '#2E9C5A', fg: '#fff' }, sj: { n: 'Septimakkorder', c: '#2D5AD6', fg: '#fff' }, omv: { n: 'Omvendinger', c: '#7A4FCF', fg: '#fff' }
};
const IT = [];
const add = o => IT.push(o);
const S3 = { t: [[3, 4, 5], 'strengene G–B–e'], m: [[2, 3, 4], 'strengene D–G–B'] };
const TA = { t: ['A', 'E', 'C'], m: ['E', 'C', 'A'] };
const bassWord = (inv, q) => ['Grunntonen', 'Tersen', 'Kvinten', 'Septimen'][inv] + ' ligger i bunnen.';
[['maj', 't', 1], ['min', 't', 2], ['maj', 'm', 2], ['min', 'm', 3]].forEach(([q, ss, lv]) => [0, 1, 2].forEach(i => {
  const a = TA[ss][i] + q, f = stack(Q[q], i, S3[ss][0]);
  add({ id: `tri:${q}:${ss}:${i}`, p: 'tri', lv, q, an: a, inv: i, title: pc => nn(pc, q === 'min') + (q === 'min' ? '-moll' : '-dur'), sub: `${INV[i]}, ${S3[ss][1]}`, notes: r => f(r, rootStr(a)),
    tip: q === 'min' && ss === 't' && i === 2 ? 'Kvinten ligger i bunnen. To av tonene ligger i C-moll-formen, og ♭3 kommer på lyse e.' : `${bassWord(i)} Formen ligger inne i ${AWORD[a[0]].replace(/ \(.*/, '')}: spill bare de tre strengene.` });
}));
const SC = { dur: [0, 2, 4, 5, 7, 9, 11], moll: [0, 2, 3, 5, 7, 8, 10], dorisk: [0, 2, 3, 5, 7, 9, 10], miksolydisk: [0, 2, 4, 5, 7, 9, 10], mollpentaton: [0, 3, 5, 7, 10] };
const SCN = { dur: 'durskala', moll: 'mollskala', dorisk: 'dorisk', miksolydisk: 'miksolydisk', mollpentaton: 'mollpentaton' };
const SCT = { dur: 'Si trinnene høyt på vei ned: 1, 7, 6, 5 …', moll: 'Lytt etter ♭6 og ♭3 på vei ned.', dorisk: 'Som moll, men med stor sekst. Den lyse tonen i soul-moll.', miksolydisk: 'Som dur, men med liten septim. Passer over 7-akkorder.', mollpentaton: 'Fem toner. Bruk den til å finne frasene, ikke bare boksen.' };
[['dur', 0, 1], ['mollpentaton', 0, 1], ['moll', 0, 2], ['dur', 1, 2], ['dorisk', 0, 2], ['miksolydisk', 0, 3], ['dorisk', 1, 3]].forEach(([k, rs, lv]) => {
  const mi = !['dur', 'miksolydisk'].includes(k);
  add({ id: `sk:${k}:${rs}`, p: 'sk', lv, sc: k, an: 'EA'[rs] + (mi ? 'min' : 'maj'), title: pc => `${nn(pc, mi)} ${SCN[k]}`, notes: run(SC[k], rs, mi, mi ? 'lo' : 'hi'), down: 1,
    sub: rs ? 'nedover fra kvinten på lyse e til grunntonen på A-strengen' : 'nedover fra grunntonen på lyse e til dyp E', tip: SCT[k] });
});
[['maj7', 0, 1], ['maj7', 1, 1], ['m7', 0, 2], ['m7', 1, 2], ['7', 0, 2], ['7', 1, 2], ['m7b5', 0, 3], ['m7b5', 1, 3]].forEach(([q, rs, lv]) => {
  const mi = isMin(q);
  add({ id: `arp:${q}:${rs}`, p: 'arp', lv, q, an: 'EA'[rs] + q, title: pc => `${chord(pc, q)}-arpeggio`, sub: `opp og ned, grunntone på ${rs ? 'A-strengen' : 'dyp E'}`, notes: run(Q[q], rs, mi, mi ? 'lo' : 'hi'),
    tip: 'Spill akkorden først. Arpeggioet ligger rett under fingrene.' });
});
[['maj7', 1, 1], ['7', 1, 1], ['m7', 1, 1], ['maj7', 0, 1], ['7', 0, 1], ['m7', 0, 1], ['m7b5', 1, 2], ['m7b5', 0, 2]].forEach(([q, rs, lv]) => {
  const a = 'EA'[rs] + q, tri = q === 'm7b5' ? 'EA'[rs] + 'm7' : 'EA'[rs] + (isMin(q) ? 'min' : 'maj');
  add({ id: `sj:${q}:${rs}`, p: 'sj', lv, q, an: tri, title: pc => chord(pc, q), sub: `grunntone på ${rs ? 'A-strengen' : 'dyp E'}`, notes: (r, root) => fromRel(AN[a], r, TU[rs] + r),
    tip: q === 'maj7' ? 'Septimen ligger ett halvt trinn under oktaven.' : q === 'm7b5' ? 'Som m7, men kvinten er senket et halvt trinn.' : 'Septimen ligger et helt trinn under oktaven.' });
});
[[2, 'A', 1], [3, 'E', 2], [0, 'E', 2], [1, 'C', 3]].forEach(([i, an, lv]) => ['maj7', 'm7', '7'].forEach(q => {
  const f = stack(Q[q], i, [2, 3, 4, 5], 1), a = an + q;
  add({ id: `omv:${q}:${i}`, p: 'omv', lv, q, an: a, inv: i, title: pc => chord(pc, q), sub: `${INV[i]}, fire lyse strenger`, notes: r => f(r, rootStr(a)),
    tip: [`Grunntonen ligger på D-strengen, en oktav over ankeret.`, 'Tersen ligger på D-strengen.', 'Finn kvinten i ankergrepet, på D-strengen. Bygg formen derfra.', 'Nesten hele formen ligger i ankergrepet. Legg til grunntonen på lyse e.'][i] });
}));

const anchorName = (it, pc) => { const q = it.an.slice(1); return chord(pc, q === 'maj' || q === 'min' ? q : q); };
const anchorWord = it => AWORD[it.an[0]];
/* legg et punkt i en toneart: finner r slik at både anker og form får plass på halsen */
function place(it, pc) {
  const rs = rootStr(it.an);
  for (const r of [0, 12].map(o => (((pc - TU[rs]) % 12) + 12) % 12 + o)) {
    const n = it.notes(r), a = fromRel(AN[it.an], r, TU[rs] + r), all = [...n, ...a].map(x => x.f);
    if (Math.min(...all) >= 0 && Math.max(...all) <= 14) return { pc, r, n, a };
  }
  return null;
}
const keysFor = it => Array.from({ length: 12 }, (_, i) => i).filter(pc => place(it, pc));

/* oppvarminger */
const g4 = (fr, lab) => fr.flatMap((f, s) => f.map((x, j) => ({ s, f: x, l: lab ? lab[j] : '' + (j + 1) })));
const all4 = Array.from({ length: 6 }, () => [5, 6, 7, 8]);
const WU = [
  { id: 'kr', t: 'Kromatisk 1–2–3–4', bpm: 60, d: 'Én tone per slag, alle strenger opp og ned. Hold fingrene nær båndene og skuldrene lave.', n: g4(all4) },
  { id: 'dn', t: 'Skala nedover', bpm: 70, d: 'Start på lyse e og gå bare nedover. Begynn på nytt fra toppen hver gang.', key: 1 },
  { id: 'sp', t: 'Edderkoppen', bpm: 50, d: 'Finger 1 og 3 på én streng, 2 og 4 på nabostrengen. Bytt streng annenhver tone: 1–2–3–4.', n: [0, 1, 2, 3, 4, 5].flatMap(s => (s % 2 ? [6, 8] : [5, 7]).map(f => ({ s, f, l: '' + (f - 4) }))) },
  { id: 'le', t: 'Legato', bpm: 60, d: 'Slå an 1. finger, hammer på 2 og 4, og dra av tilbake. Alle toner like sterke.', n: g4(Array.from({ length: 6 }, () => [5, 6, 8]), ['1', '2', '4']) },
  { id: 'dm', t: 'Dempede sekstendeler', bpm: 70, d: 'Demp strengene og la høyrehånda gå jevnt. Slå hardere bare på de fylte rutene.', rh: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0] }
];
/* backinger: akkorder relativt til tonearten, én per takt */
const BK = [
  { id: 'cf', t: 'I–IV', bpm: 72, st: 'soul', ch: [[0, 'maj'], [5, 'maj']], sc: ['dur', 0], ks: [0, 7, 5, 10, 2] },
  { id: 'cf7', t: 'Imaj7–IVmaj7', bpm: 76, st: 'soul', ch: [[0, 'maj7'], [5, 'maj7']], sc: ['dur', 0], ks: [0, 7, 5, 10, 2] },
  { id: 'dor', t: 'Dorisk vamp', bpm: 88, st: 'soul', ch: [[0, 'm7'], [5, '7']], sc: ['dorisk', 0], ks: [9, 2, 7, 5, 0] },
  { id: '251', t: 'ii–V–I i dur', bpm: 100, st: 'swing', ch: [[2, 'm7'], [7, '7'], [0, 'maj7'], [0, 'maj7']], sc: ['dur', 0], ks: [0, 5, 10, 3, 7] },
  { id: '251m', t: 'ii–V–i i moll', bpm: 90, st: 'swing', ch: [[2, 'm7b5'], [7, '7'], [0, 'm7'], [0, 'm7']], sc: ['moll', 0], ks: [9, 2, 7, 0, 5] }
];
const TASK = {
  tri: ['Komp med treklanger. Gå til nærmeste form når akkorden bytter.', 'Lag små melodier av treklangtonene. Én treklang per akkord.'],
  sk: ['Start hver frase nedover.', 'Start nedover, og la hver frase lande på en akkordtone.'],
  arp: ['Spill fritt over {a}. Bytt til arpeggioet når {b} kommer.', 'Bruk bare arpeggiotoner, og bind akkordene sammen med nærmeste tone.'],
  sj: ['Komp bare på 2 og 4. La resten være stille.', 'Komp med korte, synkoperte slag. Høyst to per takt.'],
  omv: ['Komp med omvendinger på de fire lyse strengene.', 'Veksle mellom grepet du kan fra før og en omvending av samme akkord.']
};
/* formene som vises under backingen: nærmest mulig forrige akkord */
function shapesFor(p, bk, key) {
  if (p === 'sk') { const it = IT.find(x => x.id === `sk:${bk.sc[0]}:0`); return [{ n: place(it, key).n, name: it.title(key), all: 1 }]; }
  let prev = 5;
  return bk.ch.map(([d, q]) => {
    const pc = (key + d) % 12, c = [], tq = { maj7: 'maj', 7: 'maj', m7: 'min', m7b5: 'dim' }[q] || q, sq = q === 'maj' ? 'maj7' : q;
    if (p === 'tri') [0, 1, 2].forEach(i => { const f = stack(Q[tq], i, [3, 4, 5]); [0, 12].forEach(o => c.push(f((((pc - 40) % 12) + 12) % 12 + o, 0))); });
    else if (p === 'omv') [0, 1, 2, 3].forEach(i => { const f = stack(Q[sq], i, [2, 3, 4, 5], 1); [0, 12].forEach(o => c.push(f((((pc - 40) % 12) + 12) % 12 + o, 0))); });
    else IT.filter(x => x.p === p && x.q === sq).forEach(x => { const pl = place(x, pc); if (pl) c.push(pl.n); });
    const ok = c.filter(n => n.every(x => x.f >= 0 && x.f <= 15)), mean = n => n.reduce((a, x) => a + x.f, 0) / n.length;
    ok.sort((a, b) => Math.abs(mean(a) - prev) - Math.abs(mean(b) - prev)); prev = mean(ok[0]);
    return { n: ok[0], name: p === 'tri' ? chord(pc, tq) : chord(pc, sq) };
  });
}
window.GI = { stack, INV, SUF, isMin, TU, Q, PIL, IT, WU, BK, TASK, nn, chord, place, keysFor, anchorName, anchorWord, shapesFor };
})();
