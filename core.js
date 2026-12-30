/* Tonkey-kjernen: felles lagring, repetisjon, streak, XP og Dagens økt.
   Lastes av alle sider. Alt ligger i localStorage under 'tonkey.v1'. */
(function () {
'use strict';
const KEY = 'tonkey.v1';
const SCRIPT = document.currentScript;
const ROOT = new URL('./', SCRIPT ? SCRIPT.src : location.href).href;
const GOAL_MIN = 10;

/* ---------- datoer (lokal tid) ---------- */
const pad = n => String(n).padStart(2, '0');
const ld = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => (window.__TK_TODAY || ld(new Date()));
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ld(d); };
const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5); // b - a i dager
const monday = s => { const d = pd(s), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return ld(d); };

/* ---------- lagring ---------- */
const fresh = () => ({ v: 1, it: {}, days: {}, st: { n: 0, last: '', frz: 0, fz: [], earned: 0 }, okt: null, imp: 0 });
let D;
try { D = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { D = fresh(); }
D = Object.assign(fresh(), D); D.st = Object.assign(fresh().st, D.st);
function reload() { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) { D = Object.assign(fresh(), x); D.st = Object.assign(fresh().st, D.st); } } catch (e) {} }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
const readJ = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const day = (d = today()) => D.days[d] || (D.days[d] = { xp: 0, sec: 0, done: 0, okt: 0, it: {}, s0: {} });

/* ---------- øvingspunkter ---------- */
const GAME = { bl: 'Bunnlinja', fn: 'Finn noten', ff: 'Form & Farge', ft: 'Finn tonen', iv: 'Intervaller', kf: 'Klangfarge', kp: 'Klangfarge piano', vd: 'Voicing-detektiv', rn: 'Hvilken tone?' };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function strength(it) {
  if (!it || !it.n) return 0;
  const sf = it.t && it.g0 ? clamp(it.g0 / it.t, 0.6, 1) : 1;
  return it.a * sf;
}
let lastAns = 0;
const TOUCH = {};
function ans(id, label, ok, sec, xp, goal) {
  const g = id.split(':')[0], t = today(), d = day(t);
  const it = D.it[id] || (D.it[id] = { g, n: 0, ok: 0, a: 0.5, t: null, iv: 0, due: t, last: '', first: t });
  if (!(id in d.s0)) d.s0[id] = it.n ? strength(it) : null;
  it.l = label; if (goal) it.g0 = goal;
  it.n++; if (ok) it.ok++;
  it.a = it.n === 1 ? (ok ? 1 : 0) : it.a * 0.85 + 0.15 * (ok ? 1 : 0);
  if (sec != null && ok) it.t = it.t == null ? sec : it.t * 0.8 + 0.2 * sec;
  it.last = t;
  const a = d.it[id] || (d.it[id] = [0, 0]); a[0] += ok ? 1 : 0; a[1]++;
  d.xp += xp || 0;
  const now = Date.now(); if (lastAns) d.sec += Math.min((now - lastAns) / 1000, 30); lastAns = now;
  const tc = TOUCH[id] || (TOUCH[id] = [0, 0]); tc[0] += ok ? 1 : 0; tc[1]++;
  checkDone(); save();
}
/* tid og XP fra øving uten svar (Gitarøkta) */
function addTime(sec, xp) { reload(); const d = day(); d.sec += sec; d.xp += xp || 0; checkDone(); save(); }
/* repetisjon: kalles når en runde/stasjon er ferdig */
function flush() {
  const t = today();
  Object.entries(TOUCH).forEach(([id, [ok, n]]) => {
    const it = D.it[id]; if (!it) return; const acc = ok / n;
    if (acc >= 0.9 && strength(it) >= 0.8) it.iv = it.iv ? Math.min(60, Math.round(it.iv * 2.3)) : 2;
    else if (acc >= 0.7) it.iv = Math.max(1, Math.min(it.iv || 1, 3));
    else it.iv = 1;
    it.due = addD(t, it.iv);
    delete TOUCH[id];
  });
  save();
}
addEventListener('pagehide', flush);

/* ---------- streak og frys ---------- */
function checkDone() {
  const t = today(), d = day(t);
  if (d.done || !(d.okt || d.sec >= GOAL_MIN * 60)) return;
  d.done = 1; const s = D.st;
  if (!s.last) s.n = 1;
  else {
    const gap = diff(s.last, t) - 1;
    if (gap <= 0) s.n += gap < 0 ? 0 : 1;
    else if (gap <= s.frz) { for (let i = 1; i <= gap; i++) s.fz.push(addD(s.last, i)); s.frz -= gap; s.n++; }
    else s.n = 1;
  }
  s.last = t;
  if (s.n >= 7 && s.n % 7 === 0 && s.earned !== s.n && s.frz < 2) { s.frz++; s.earned = s.n; }
  save();
}
function streakNow() {
  const s = D.st, t = today();
  if (!s.last) return { n: 0, alive: false, pending: [] };
  const gap = diff(s.last, t) - 1;
  if (gap <= 0) return { n: s.n, alive: true, pending: [] };
  if (gap <= s.frz) return { n: s.n, alive: true, pending: Array.from({ length: gap }, (_, i) => addD(s.last, i + 1)) };
  return { n: 0, alive: false, pending: [], lost: s.n };
}
function week() {
  const t = today(), m = monday(t), sn = streakNow();
  return Array.from({ length: 7 }, (_, i) => {
    const d = addD(m, i), x = D.days[d];
    const st = d > t ? 'future' : x && x.done ? 'done' : D.st.fz.includes(d) || sn.pending.includes(d) ? 'frozen' : d === t ? 'today' : 'missed';
    return { d, st, lab: ['Ma', 'Ti', 'On', 'To', 'Fr', 'Lø', 'Sø'][i], min: x ? Math.floor(x.sec / 60) : 0 };
  });
}
function xpWeek(off = 0) {
  const m = addD(monday(today()), -7 * off);
  let s = 0; for (let i = 0; i < 7; i++) { const x = D.days[addD(m, i)]; if (x) s += x.xp; }
  return s;
}
function xpUntilNow(off) { // forrige ukes XP fram til samme ukedag
  const m = addD(monday(today()), -7 * off), w = (pd(today()).getDay() + 6) % 7;
  let s = 0; for (let i = 0; i <= w; i++) { const x = D.days[addD(m, i)]; if (x) s += x.xp; }
  return s;
}

/* ---------- spillenes nivådata (kun det planleggeren trenger) ---------- */
const BL = [[0,[0,7],'Hjemme eller borte'],[0,[0,5,7],'Tre akkorder'],[0,[0,5,7,9],'Sekseren'],[0,[0,2,5,7,9],'Toeren'],[0,[0,2,4,5,7,9],'Treeren'],[0,[0,2,4,5,7,9],'Hele familien'],[1,[0,5,7],'Moll hjemme'],[1,[0,3,5,8,10],'Popmoll'],[1,[0,5,7,8,10],'v eller V?'],[0,[0,5,7,9,10],'Flatsjuer’n'],[0,[0,5,7,9],'Mollfirer'],[0,[0,3,5,7,8,10],'Mørke gjester'],[0,[0,4,5,7,9],'Tersen i bunn'],[0,[0,4,5,7,9,11],'Ledetonen'],[0,[0,2,5,7],'Kvint i bunn'],[0,[0,2,5,7],'Dobbeldominant'],[0,[0,4,5,7,9],'Veien til seks'],[0,[0,5,7,9],'Sjuere'],[0,[0,2,4,5,7,9],'Gåbass'],[0,[0,2,4,5,7,9,10],'Ekte miks']];
const FF = ['Kvinter','Ters eller kvint','Treklanger','Åpne akkorder','Barré','Omvendinger','Sus og add9','Åpne sjuere','Skallgrep','Drop 2 og drop 3','Utvidelser','Fri hals'];
const NLN = ['Dype E · bånd 0–5','Dype E · bånd 5–10','Dype E · bånd 7–12','Dype E · hele strengen','A-strengen · bånd 0–5','A-strengen · bånd 5–10','A-strengen · bånd 7–12','A-strengen · hele strengen','E og A sammen','E og A med halvtoner','D-strengen · bånd 0–5','D-strengen · bånd 5–10','D-strengen · bånd 7–12','D-strengen · hele strengen','G-strengen · bånd 0–5','G-strengen · bånd 5–10','G-strengen · bånd 7–12','G-strengen · hele strengen','D og G sammen','B-strengen · bånd 0–5','B-strengen · bånd 5–10','B-strengen · bånd 7–12','B-strengen · hele strengen','Lyse e','B og lyse e','Første posisjon','Midt på halsen','Opp mot 12','Finn alle','Hele halsen','Oktav: første posisjon','Oktav: hele halsen','Noter: første posisjon','Noter: hele halsen'];
const RLN = NLN.filter((_, i) => i < 28 || i === 29);
const NL_MAP = [0,3,7,8,9,18,24,25,26,27,28,29,30,31,32,33];
const FT = ['Naboer','Én streng','To strenger','Første posisjon','Midt på halsen','Hele halsen','Referanse av og til','Uten referanse'];
const UP = [1,2,3,4,5,6,7,8,9,10,11,12];
const IVL = [['Sekunder og terser',[1,2,3,4]],['Kvart, kvint og oktav',[5,7,12]],['Alt på én streng',UP],['Kvart og kvint',[5,7]],['Terser',[3,4,5,7]],['Sekster og tritonus',[3,4,6,8,9]],['Alt på neste streng',[2,3,4,5,6,7,8,9]],['Septimer og oktav',[10,11,12]],['Alt to strenger opp',[7,8,9,10,11,12]],['Gjennom warpen',[3,4,5,7]],['Warp eller ikke',[3,4,5,7,9]],['Oktaver over warpen',[10,11,12]],['Hele toppen',[2,3,4,5,7,8,9,10,11,12]],['Første posisjon',UP],['Midt på halsen',UP],['Hele halsen',UP],['Nedover',[3,4,5,7,12]],['Opp og ned',UP],['Hør og finn: nær',[3,4,5,7,12]],['Hør og finn: hele halsen',UP]];
const KFL = [['Lys eller mørk',['maj','min']],['Dur eller moll overalt',['maj','min']],['Fire treklanger',['maj','min','dim','aug']],['Svevende',['sus2','sus4','maj']],['Maj7 eller 7',['maj7','dom7']],['Tre sjuere',['maj7','dom7','m7']],['Mørke sjuere',['m7','m7b5','dim7']],['Alle sjuere',['maj7','dom7','m7','m7b5']],['Lyse farger',['six','maj7','add9','maj9']],['Mollfarger',['min','m7','m6','m9']],['Dominantfarger',['dom7','nine','thirteen','s9']],['Fri blanding',[]]];
const KPLN = [['Lys eller mørk',['maj','min']],['Fire treklanger',['maj','min','dim','aug']],['Svevende',['sus2','sus4','maj']],['Spredte treklanger',['maj','min','dim','aug']],['Maj7 eller 7',['maj7','dom7']],['Tre sjuere',['maj7','dom7','m7']],['Skallgrep',['maj7','dom7','m7','six']],['Mørke sjuere',['m7','m7b5','dim7']],['Lyse farger',['six','maj7','add9','maj9']],['Mollfarger',['min','m7','m6','m9']],['Rotløse grep',['maj9','nine','m9','thirteen']],['Dominantfarger',['dom7','nine','thirteen','s9']],['Fri blanding',[]]];
const VDL = ['Hvem er i bunnen?','Hvem er på toppen?','Spredte treklanger','Gitartreklanger','Sjuere: bunnen','Sjuere: toppen','Tett eller drop 2','Gitargrep','Skall og rotløst','Hele saken'];
const STR = ['den dype E-strengen', 'A-strengen', 'D-strengen', 'G-strengen', 'B-strengen', 'den lyse e-strengen'];
const STS = ['Dype E', 'A', 'D', 'G', 'B', 'Lyse e'];
const ZN = [[0, 5], [5, 10], [7, 12]];
const fnId = (s, z) => `fn:${s}:${z}`;
const fnLabel = (s, z) => `${STS[s]}-strengen ${ZN[z][0]}–${ZN[z][1]}`;
const DGN = ['1','♭2','2','♭3','3','4','♯4','5','♭6','6','♭7','7'];

const pct = x => Math.round(x * 100) + ' %';
const stars = (o, i) => (o && o[i] && o[i].st) || 0;
const unlocked = (o, i, open) => i === 0 || open || stars(o, i - 1) >= 2 || !!(o && o[i]);
const frontier = (o, n, open) => { let f = 0; for (let i = 0; i < n; i++) if (unlocked(o, i, open)) f = i; return f; };
const nextUp = (o, n, open) => { for (let i = 0; i < n; i++) if (unlocked(o, i, open) && stars(o, i) < 2) return i; return frontier(o, n, open); };
const itemsOf = g => Object.entries(D.it).filter(([id, it]) => it.g === g && it.n >= 3).map(([id, it]) => ({ id, it, s: strength(it) })).sort((a, b) => a.s - b.s);
const isDue = it => it.due <= today();

function planBL() {
  const S = readJ('bunnlinja.v1'), o = S.lv || {}, open = S.set && S.set.open, F = frontier(o, BL.length, open);
  const weak = itemsOf('bl').find(x => x.s < 0.75 || isDue(x.it));
  if (weak) {
    const [, m, deg] = weak.id.split(':').map(Number);
    let j = -1; for (let i = 0; i <= F; i++) if (BL[i][0] === m && BL[i][1].includes(deg) && unlocked(o, i, open)) j = i;
    if (j >= 0) return { lv: j, tag: weak.s < 0.75 ? 'Svak' : 'Repetisjon', sub: `trinn ${DGN[deg]}`, why: weak.s < 0.75 ? `${weak.it.l} er svakest akkurat nå (${pct(weak.s)}).` : `${weak.it.l} er klar for repetisjon.` };
  }
  const U = nextUp(o, BL.length, open);
  return { lv: U, tag: stars(o, U) >= 2 ? 'Repetisjon' : o[U] ? 'Fortsett' : 'Ny', sub: BL[U][2], why: o[U] ? 'Nivået du er på nå.' : 'Neste nivå: nytt stoff.' };
}
function planFF() {
  const S = readJ('formogfarge.v1'), o = S.lv || {}, open = S.set && S.set.open, F = frontier(o, FF.length, open);
  const weak = itemsOf('ff').find(x => x.s < 0.7 || isDue(x.it));
  const U = nextUp(o, FF.length, open), fr = stars(o, U) < 2;
  if (weak && (!fr || weak.s < 0.7)) { const i = +weak.id.split(':L')[1]; if (unlocked(o, i, open)) return { lv: i, tag: weak.s < 0.7 ? 'Svak' : 'Repetisjon', sub: FF[i], why: weak.s < 0.7 ? `${FF[i]} har lav treff (${pct(weak.s)}).` : `${FF[i]} er klar for repetisjon.` }; }
  return { lv: U, tag: !fr ? 'Repetisjon' : o[U] ? 'Fortsett' : 'Ny', sub: FF[U], why: o[U] ? 'Nivået du er på nå.' : 'Neste nivå: nye grep.' };
}
function planFN() {
  const S = readJ('formogfarge.v1'), open = S.set && S.set.open;
  let o = S.nl || {};
  if (!S.nlv) { const m = {}; Object.entries(o).forEach(([i, v]) => { if (NL_MAP[i] != null) m[NL_MAP[i]] = v; }); o = m; }
  const F = nextUp(o, NLN.length, open);
  const zones = Object.entries(D.it).filter(([id, it]) => /^fn:\d:\d$/.test(id) && it.n >= 3).map(([id, it]) => { const [, s, z] = id.split(':').map(Number); return { s, z, it, v: strength(it) }; }).sort((a, b) => a.v - b.v);
  const zst = (x, tag, why) => { const acc = !!(x.it.n >= 20 && x.it.a > 0.85); return { s: x.s, lo: ZN[x.z][0], hi: ZN[x.z][1], acc, tag, sub: `${STS[x.s]}-strengen ${ZN[x.z][0]}–${ZN[x.z][1]}`, why }; };
  if (zones.length && zones[0].v < 0.7) return zst(zones[0], 'Svak', `${fnLabel(zones[0].s, zones[0].z)} er tregest eller mest usikker (${pct(zones[0].v)}).`);
  if (stars(o, F) < 2) return { lv: F, tag: o[F] ? 'Fortsett' : 'Ny', sub: NLN[F], why: o[F] ? 'Nivået du er på nå i Finn noten.' : 'Neste nivå i Finn noten.' };
  const due = zones.find(x => isDue(x.it));
  if (due) return zst(due, 'Repetisjon', `${fnLabel(due.s, due.z)} er klar for repetisjon.`);
  return { lv: F, tag: 'Repetisjon', sub: NLN[F], why: 'Holder hele halsen ved like.' };
}
function planRN() {
  const S = readJ('formogfarge.v1'), open = S.set && S.set.open, o = S.rl || {}, F = nextUp(o, RLN.length, open);
  const zones = Object.entries(D.it).filter(([id, it]) => /^rn:\d:\d$/.test(id) && it.n >= 3).map(([id, it]) => { const [, s, z] = id.split(':').map(Number); return { s, z, it, v: strength(it) }; }).sort((a, b) => a.v - b.v);
  const zst = (x, tag, why) => ({ s: x.s, lo: ZN[x.z][0], hi: ZN[x.z][1], acc: !!(x.it.n >= 20 && x.it.a > 0.85), tag, sub: `${STS[x.s]}-strengen ${ZN[x.z][0]}–${ZN[x.z][1]}`, why });
  if (zones.length && zones[0].v < 0.7) return zst(zones[0], 'Svak', `Å lese ${fnLabel(zones[0].s, zones[0].z)} går tregest (${pct(zones[0].v)}).`);
  if (stars(o, F) < 2) return { lv: F, tag: o[F] ? 'Fortsett' : 'Ny', sub: RLN[F], why: o[F] ? 'Nivået du er på nå i Hvilken tone?' : 'Neste nivå i Hvilken tone?' };
  const due = zones.find(x => isDue(x.it));
  if (due) return zst(due, 'Repetisjon', `${fnLabel(due.s, due.z)} er klar for repetisjon.`);
  return { lv: F, tag: 'Repetisjon', sub: RLN[F], why: 'Holder lesingen ved like.' };
}
function planFT() {
  const S = readJ('formogfarge.v1'), o = S.tl || {}, open = S.set && S.set.open, F = frontier(o, FT.length, open);
  return { lv: F, rush: 60, tag: 'Avslutning', sub: '60 sek', why: `Tidsprøve på «${FT[F]}». Så mange du rekker.` };
}
function planIV() {
  const S = readJ('formogfarge.v1'), o = S.il || {}, open = S.set && S.set.open, F = frontier(o, IVL.length, open), U = nextUp(o, IVL.length, open);
  const weak = itemsOf('iv').find(x => x.s < 0.7 || (stars(o, U) >= 2 && isDue(x.it)));
  if (weak) {
    const iv = +weak.id.split(':')[1]; let j = -1;
    for (let i = 0; i <= F; i++) if (IVL[i][1].includes(iv) && unlocked(o, i, open)) j = i;
    if (j >= 0) return { lv: j, tag: weak.s < 0.7 ? 'Svak' : 'Repetisjon', sub: IVL[j][0], why: weak.s < 0.7 ? `${weak.it.l} er svakest akkurat nå (${pct(weak.s)}).` : `${weak.it.l} er klar for repetisjon.` };
  }
  return { lv: U, tag: stars(o, U) >= 2 ? 'Repetisjon' : o[U] ? 'Fortsett' : 'Ny', sub: IVL[U][0], why: o[U] ? 'Nivået du er på nå i Intervaller.' : 'Neste nivå: nye former på brettet.' };
}
function planKF(m) {
  const P = m === 'p', LL = P ? KPLN : KFL, S = readJ('formogfarge.v1'), o = (P ? S.kp : S.kl) || {}, open = S.set && S.set.open, F = frontier(o, LL.length, open), U = nextUp(o, LL.length, open);
  const weak = itemsOf(P ? 'kp' : 'kf').find(x => x.s < 0.7 || (stars(o, U) >= 2 && isDue(x.it)));
  if (weak) {
    const q = weak.id.split(':')[1]; let j = -1;
    for (let i = 0; i <= F; i++) if (LL[i][1].includes(q) && unlocked(o, i, open)) j = i;
    if (j >= 0) return { lv: j, m, tag: weak.s < 0.7 ? 'Svak' : 'Repetisjon', sub: LL[j][0], why: weak.s < 0.7 ? `${weak.it.l} er svakest akkurat nå (${pct(weak.s)}).` : `${weak.it.l} er klar for repetisjon.` };
  }
  return { lv: U, m, tag: stars(o, U) >= 2 ? 'Repetisjon' : o[U] ? 'Fortsett' : 'Ny', sub: LL[U][0], why: o[U] ? `Nivået du er på nå i Klangfarge${P ? ' (piano)' : ''}.` : 'Neste nivå: nye akkordfarger.' };
}
function planVD() {
  const S = readJ('formogfarge.v1'), o = S.vd || {}, open = S.set && S.set.open, U = nextUp(o, VDL.length, open);
  const weak = itemsOf('vd').find(x => x.s < 0.6);
  return { lv: U, tag: weak ? 'Svak' : stars(o, U) >= 2 ? 'Repetisjon' : o[U] ? 'Fortsett' : 'Ny', sub: VDL[U], why: weak ? `${weak.it.l.replace('Detektiv: ', '')} er det du oftest bommer på (${pct(weak.s)}).` : o[U] ? 'Nivået du er på nå i Voicing-detektiv.' : 'Nye saker venter.' };
}
function makePlan() {
  const iv = planIV(), fn = planFN(), bl = planBL(), ff = planFF(), ft = planFT(), rot = Math.round(pd(today()) / 864e5) % 4, alt = Math.round(pd(today()) / 864e5) % 2 === 1, rn = planRN(), kf = planKF(rot === 2 ? 'p' : 'g'), vd = planVD();
  const st = [
    alt ? { g: 'rn', c: '#F1BF1C', fg: '#17161A', title: 'Hvilken tone?', sub: rn.sub, tag: rn.tag, why: rn.why, url: 'formogfarge/', cfg: rn.lv != null ? { lv: rn.lv } : { s: rn.s, lo: rn.lo, hi: rn.hi, acc: rn.acc }, what: rn.lv != null ? `«${RLN[rn.lv]}». Ti prikker på halsen. Si hvilken tone det er.` : `${STR[rn.s][0].toUpperCase() + STR[rn.s].slice(1)}, bånd ${rn.lo}–${rn.hi}. Ti prikker. Si hvilken tone det er.` }
      : { g: 'fn', c: '#F1BF1C', fg: '#17161A', title: 'Finn noten', sub: fn.sub, tag: fn.tag, why: fn.why, url: 'formogfarge/', cfg: fn.lv != null ? { lv: fn.lv } : { s: fn.s, lo: fn.lo, hi: fn.hi, acc: fn.acc }, what: fn.lv != null ? `«${NLN[fn.lv]}». Ti noter, så fort du kan.` : `${STR[fn.s][0].toUpperCase() + STR[fn.s].slice(1)}, bånd ${fn.lo}–${fn.hi}. Ti noter, så fort du kan.` },
    { g: 'iv', c: '#7A4FCF', fg: '#fff', title: 'Intervaller', sub: iv.sub, tag: iv.tag, why: iv.why, url: 'formogfarge/', cfg: { lv: iv.lv, n: 6 }, what: `«${IVL[iv.lv][0]}». Seks intervaller fra R.` },
    { g: 'bl', c: '#E4432D', fg: '#fff', title: 'Bunnlinja', sub: bl.sub, tag: bl.tag, why: bl.why, url: 'bunnlinja/', cfg: { lv: bl.lv, n: 5 }, what: `«${BL[bl.lv][2]}». Fem progresjoner. Hør bassen.` },
    { g: 'ff', c: '#2D5AD6', fg: '#fff', title: 'Form & Farge', sub: ff.sub, tag: ff.tag, why: ff.why, url: 'formogfarge/', cfg: { lv: ff.lv, n: 4 }, what: `«${FF[ff.lv]}». Fire akkorder. Bygg grepet.` },
    rot === 0 ? { g: 'ft', c: '#2E9C5A', fg: '#fff', title: 'Finn tonen', sub: ft.sub, tag: ft.tag, why: ft.why, url: 'formogfarge/', cfg: { lv: ft.lv, rush: 60 }, what: `«${FT[ft.lv]}». 60 sekunder. Så mange du rekker.` }
      : rot === 3 ? { g: 'vd', c: '#1F7A7A', fg: '#fff', title: 'Voicing-detektiv', sub: vd.sub, tag: vd.tag === 'Ny' || vd.tag === 'Svak' ? vd.tag : 'Avslutning', why: vd.why, url: 'formogfarge/', cfg: { lv: vd.lv, n: 5 }, what: `«${VDL[vd.lv]}». Fem saker. Finn bunnen, toppen og grepet.` }
      : { g: 'kf', c: '#DB5A9C', fg: '#fff', title: kf.m === 'p' ? 'Klangfarge · piano' : 'Klangfarge', sub: kf.sub, tag: kf.tag === 'Ny' || kf.tag === 'Svak' ? kf.tag : 'Avslutning', why: kf.why, url: 'formogfarge/', cfg: { lv: kf.lv, n: 8, m: kf.m }, what: `«${(kf.m === 'p' ? KPLN : KFL)[kf.lv][0]}». Åtte akkorder på ${kf.m === 'p' ? 'piano' : 'gitar'}. Sveip mot fargen.` }
  ];
  D.okt = { d: today(), st, i: 0, res: [], done: 0 };
  save(); return D.okt;
}
function plan(fresh) {
  if (fresh || !D.okt || D.okt.d !== today()) return makePlan();
  return D.okt;
}

/* ---------- økt-flyt ---------- */
const stUrl = (o, i) => ROOT + o.st[i].url + '?okt=' + i;
function startOkt(fresh) { const o = plan(fresh); if (o.done) { makePlan(); } location.href = stUrl(D.okt, D.okt.i); }
function station() {
  const q = new URLSearchParams(location.search).get('okt');
  if (q == null || !D.okt || D.okt.d !== today() || D.okt.done) return null;
  const i = +q; if (i !== D.okt.i || !D.okt.st[i]) return null;
  return Object.assign({ i, of: D.okt.st.length, prev: D.okt.res[i - 1] || null, prevSt: D.okt.st[i - 1] || null }, D.okt.st[i]);
}
function stationDone(res) {
  flush(); const o = D.okt; if (!o) return leave();
  o.res[o.i] = Object.assign({ t: Date.now() }, res); o.i++;
  if (o.i >= o.st.length) { o.done = 1; const d = day(); if (!d.okt) { d.okt = 1; d.xp += 20; } checkDone(); }
  save();
  location.href = o.done ? ROOT + 'okt.html' : stUrl(o, o.i);
}
function leave() { flush(); location.href = ROOT; }

/* ---------- mellom stasjoner (vises over spillet, og er trykket som låser opp lyd) ---------- */
function gate(st, go) {
  const css = `.tkg{position:fixed;inset:0;z-index:999;background:${st.c};color:${st.fg};font-family:"Schibsted Grotesk",system-ui,sans-serif;display:flex;flex-direction:column;padding:max(16px,env(safe-area-inset-top)) 18px max(20px,env(safe-area-inset-bottom));gap:16px;overflow:auto}
.tkg *{box-sizing:border-box}.tkg button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.tkg .tp{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center}
.tkg .x{width:44px;height:44px;border-radius:50%;border:0;background:color-mix(in srgb,${st.fg} 12%,transparent);color:inherit;display:grid;place-items:center}
.tkg .bars{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}.tkg .bars i{height:10px;border-radius:6px;background:color-mix(in srgb,${st.fg} 22%,transparent)}.tkg .bars i.d{background:${st.fg}}.tkg .bars i.c{box-shadow:inset 0 0 0 2px ${st.fg}}
.tkg .xp{font-weight:800;font-size:15px}
.tkg .pv{align-self:flex-start;display:flex;gap:8px;align-items:center;background:#17161A;color:#F4F0E7;border-radius:16px;padding:10px 14px;font-weight:700;font-size:15px}
.tkg .mid{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px}
.tkg .k{font-weight:800;font-size:15px}.tkg h1{margin:0;font-size:clamp(48px,15vw,64px);line-height:.95;font-weight:800;letter-spacing:-.04em}
.tkg .w{margin:0;font-size:20px;font-weight:600;line-height:1.3}
.tkg .why{display:flex;gap:8px;align-items:flex-start;background:color-mix(in srgb,${st.fg} 10%,transparent);border-radius:14px;padding:10px 12px;font-size:15px;font-weight:600;line-height:1.3}
.tkg .go{min-height:58px;border:0;border-radius:999px;background:${st.fg};color:${st.c};font-size:19px;font-weight:800}
.tkg .sk{background:none;border:0;color:inherit;font-weight:700;font-size:14px;min-height:40px;text-decoration:underline;text-underline-offset:3px}`;
  const done = (D.okt && D.okt.res) || [], xp = done.reduce((a, r) => a + ((r && r.xp) || 0), 0);
  const pv = st.prev && st.prevSt ? `<div class="pv"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3FBF72" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${st.prevSt.title}: ${st.prev.line || 'ferdig'}</div>` : '';
  const el = document.createElement('div'); el.className = 'tkg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Stasjon ${st.i + 1} av ${st.of}: ${st.title}`);
  el.innerHTML = `<style>${css}</style><div class="tp"><button class="x" aria-label="Avslutt økta"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="bars">${D.okt.st.map((_, j) => `<i class="${j < st.i ? 'd' : j === st.i ? 'c' : ''}"></i>`).join('')}</div><span class="xp">+${xp} XP</span></div>${pv}
<div class="mid"><span class="k">Stasjon ${st.i + 1} av ${st.of}</span><h1>${st.title}</h1><p class="w">${st.what}</p><div class="why"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="flex:none;margin-top:1px"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Valgt fordi: ${st.why}</span></div></div>
<button class="go">Start</button><button class="sk">Hopp over denne stasjonen</button>`;
  document.body.appendChild(el);
  const meta = document.querySelector('meta[name=theme-color]'), old = meta && meta.content; if (meta) meta.content = st.c;
  el.querySelector('.x').onclick = leave;
  el.querySelector('.sk').onclick = () => stationDone({ skip: 1, xp: 0, line: 'hoppet over' });
  el.querySelector('.go').onclick = () => { el.remove(); if (meta) meta.content = old; go(); };
}

/* ---------- «Øret ditt» ---------- */
function ear() {
  const all = Object.entries(D.it).filter(([, it]) => it.n >= 3).map(([id, it]) => ({ id, it, s: strength(it) }));
  const weak = all.filter(x => x.s < 0.75).sort((a, b) => a.s - b.s).slice(0, 2);
  const nw = Object.entries(D.it).filter(([, it]) => it.n > 0 && it.n < 8).map(([id, it]) => ({ id, it, s: strength(it) })).slice(0, 1);
  const sure = all.filter(x => x.s >= 0.9 && x.it.n >= 10).sort((a, b) => b.it.n - a.it.n).slice(0, 1);
  return { weak, nw, sure };
}
function stronger(d = today()) {
  const x = D.days[d]; if (!x) return [];
  return Object.keys(x.it).map(id => { const it = D.it[id]; return { id, l: it && it.l, g: it && it.g, from: x.s0[id], to: strength(it), n: x.it[id][1], ok: x.it[id][0] }; })
    .sort((a, b) => b.n - a.n);
}

/* ---------- engangsimport av gammel fremgang ---------- */
function importOld() {
  if (D.imp) return; D.imp = 1;
  const B = readJ('bunnlinja.v1'), F = readJ('formogfarge.v1'), t = today();
  Object.entries(B.deg || {}).forEach(([tb, [ok, n]]) => { if (!n) return; const id = `bl:0:${tb}`; D.it[id] = { g: 'bl', l: `${DGN[tb]} i bassen`, n, ok, a: ok / n, t: null, iv: 1, due: t, last: '', first: t }; });
  Object.entries(F.lv || {}).forEach(([i, v]) => { if (!v || !v.st) return; D.it[`ff:L${i}`] = { g: 'ff', l: `Akkorder: ${FF[i]}`, n: 10, ok: 0, a: [0.4, 0.6, 0.8, 0.95][v.st], t: null, iv: v.st >= 3 ? 4 : 1, due: t, last: '', first: t }; });
  Object.entries(F.tl || {}).forEach(([i, v]) => { if (!v || !v.st) return; D.it[`ft:L${i}`] = { g: 'ft', l: `Finn tonen: ${FT[i]}`, n: 10, ok: 0, a: [0.4, 0.6, 0.8, 0.95][v.st], t: null, iv: 1, due: t, last: '', first: t }; });
  // streak fra Bunnlinja (datoformat uten nuller: 2026-12-9)
  if (B.last && B.streak) { const [y, m, d] = B.last.split('-').map(Number), last = `${y}-${pad(m)}-${pad(d)}`; if (diff(last, t) <= 1) { D.st.n = B.streak; D.st.last = last; } }
  save();
}
importOld();

/* ---------- offline ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => {});

window.TK = { root: ROOT, reload, today, ans, addTime, flush, plan, startOkt, station, stationDone, leave, gate, streakNow, week, xpWeek, xpUntilNow, ear, stronger, strength, day, data: () => D, save, GOAL_MIN, fnId, fnLabel, ZN, DGN, GAME };
})();
