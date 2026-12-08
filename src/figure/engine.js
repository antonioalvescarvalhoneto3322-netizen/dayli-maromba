// @ts-nocheck
/* Motor de ilustração 2D dos exercícios.
 * Um boneco articulado (cinemática direta + IK de 2 segmentos) desenhado em SVG.
 * Cada "template" descreve a pose inicial (A) e final (B) de um padrão de movimento;
 * o exercício escolhe o template, o equipamento e os músculos destacados.
 * Gera marcação SVG com cores em var(--fig-*); o app troca as variáveis pelas cores do tema
 * (ver Figure.tsx) e desenha com SvgXml do react-native-svg.
 */

const L = { T: 52, UA: 30, FA: 27, TH: 38, SH: 37, FT: 12, NECK: 5, HEAD: 9 };
const FLOOR = 177;
const rad = (d) => (d * Math.PI) / 180;
const vec = (a, l = 1) => [Math.sin(rad(a)) * l, Math.cos(rad(a)) * l];
const ang = (dx, dy) => (Math.atan2(dx, dy) * 180) / Math.PI;
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
const lerp = (a, b, k) => a + (b - a) * k;

function ik(base, target, a, b, bend) {
  const dx = target[0] - base[0], dy = target[1] - base[1];
  let d = Math.hypot(dx, dy);
  d = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, d));
  const th = ang(dx, dy);
  const c = (a * a + d * d - b * b) / (2 * a * d);
  const al = (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
  const a1 = th + bend * al;
  const j = add(base, vec(a1, a));
  return [a1, ang(target[0] - j[0], target[1] - j[1])];
}

// ---------- resolve uma pose (parâmetros -> pontos) ----------
function solve(p) {
  const front = p.view === 'front';
  let hip = [p.x ?? 100, p.y ?? 100];
  const u = vec(p.t);
  const n = [-u[1], u[0]]; // normal "frente" do tronco
  const tl = L.T * (p.tL ?? 1);
  const g = { hip, u, n, front };
  const tor = () => {
    g.sh = add(g.hip, vec(p.t, tl));
    g.shP = add(g.sh, vec(p.t, p.sup || 0));
    g.head = add(g.sh, vec(p.t + (p.hd || 0), L.NECK + L.HEAD));
    g.neck = add(g.sh, vec(p.t + (p.hd || 0), L.NECK));
  };
  tor();
  const rel = (a, side) => (front ? (p.t - 180) + side * a : a);

  // pernas
  const legBase = (side) => (front ? add(g.hip, [n[0] * 8 * side, n[1] * 8 * side]) : g.hip);
  function leg(sfx, side) {
    const base = legBase(side);
    const tl2 = L.TH * (p['thL' + sfx] ?? p.thL ?? 1), sl = L.SH * (p['shL' + sfx] ?? p.shL ?? 1);
    let th, sh;
    const target = p['footAt' + sfx];
    if (target && !front) [th, sh] = ik(base, target, tl2, sl, p['kb' + sfx] ?? p.kb ?? 1);
    else {
      th = rel(p['th' + sfx] ?? p.th ?? 0, side);
      sh = rel(p['sh' + sfx] ?? p.sh ?? 0, side);
    }
    const knee = add(base, vec(th, tl2));
    const ankle = add(knee, vec(sh, sl));
    const ftA = front ? (p.t - 180) + side * 90 : p['ft' + sfx] ?? p.ft ?? 90;
    const toe = add(ankle, vec(ftA, front ? 5 : L.FT));
    return { base, knee, ankle, toe, th, sh };
  }
  g.leg1 = leg('', 1);
  g.leg2 = leg('2', -1);
  if (!front && p.footAt && !p.footAt2 && p.th2 == null) g.leg2 = g.leg1;

  // âncora (pé, dedo, joelho) -> translada tudo
  if (p.anchor) {
    const pt = g.leg1[p.anchor];
    const d = [p.ax == null ? 0 : p.ax - pt[0], p.ay - pt[1]];
    g.hip = hip = add(hip, d);
    tor();
    for (const lg of [g.leg1, g.leg2]) for (const k of ['base', 'knee', 'ankle', 'toe']) lg[k] = add(lg[k], d);
    if (g.leg2 === g.leg1) g.leg2 = g.leg1;
  }

  // braços
  const armBase = (side) => (front ? add(g.shP, [n[0] * 13 * side, n[1] * 13 * side]) : g.shP);
  function arm(sfx, side) {
    const base = armBase(side);
    const ul = L.UA * (p['uaL' + sfx] ?? p.uaL ?? 1), fl = L.FA * (p['faL' + sfx] ?? p.faL ?? 1);
    let ua, fa;
    let target = p['handAt' + sfx];
    const tr = p['handT' + sfx];
    if (tr) target = add(base, [u[0] * tr[0] + n[0] * tr[1], u[1] * tr[0] + n[1] * tr[1]]);
    if (target && !front) [ua, fa] = ik(base, target, ul, fl, p['eb' + sfx] ?? p.eb ?? 1);
    else {
      ua = rel(p['ua' + sfx] ?? p.ua ?? 0, side);
      fa = rel(p['fa' + sfx] ?? p.fa ?? 0, side);
    }
    const elbow = add(base, vec(ua, ul));
    const hand = add(elbow, vec(fa, fl));
    const hw = p['hw' + sfx] ?? p.hw;
    const grip = hw == null ? hand : add(hand, vec(fa + hw, 8));
    return { base, elbow, hand, ua, fa, grip, hasGrip: hw != null };
  }
  g.arm1 = arm('', 1);
  const hasFar = ['ua2', 'fa2', 'handAt2', 'handT2'].some((k) => p[k] != null);
  g.arm2 = front || hasFar ? arm('2', -1) : g.arm1;
  if (!front && !hasFar) g.arm2 = g.arm1;
  if (front && !hasFar) {
    // espelha
    const q = Object.assign({}, p);
    g.arm2 = arm('', -1);
  }
  if (front && p.th2 == null && p.footAt2 == null) {
    /* já espelhado em leg() */
  }
  return g;
}

// ---------- interpolação de parâmetros ----------
function mix(A, B, k) {
  const o = {};
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  for (const key of keys) {
    const a = A[key], b = B[key];
    if (a == null) o[key] = b;
    else if (b == null) o[key] = a;
    else if (typeof a === 'number') o[key] = lerp(a, b, k);
    else if (Array.isArray(a)) o[key] = a.map((v, i) => lerp(v, b[i], k));
    else o[key] = k < 0.5 ? a : b;
  }
  return o;
}

// ---------- músculos ----------
// seg, início, fim, lado (+1 frente p/ membros / costas p/ tronco), offset, largura
const MUSCLE_SHAPES = {
  biceps: ['ua', 0.22, 0.8, 1, 2.6, 6],
  triceps: ['ua', 0.2, 0.82, -1, 2.6, 6],
  forearm: ['fa', 0.08, 0.55, 1, 2, 5.5],
  delts: ['ua', -0.02, 0.26, 0, 0, 10],
  chest: ['torso', 0.62, 0.9, -1, 5, 11],
  abs: ['torso', 0.14, 0.56, -1, 5, 9],
  lats: ['torso', 0.38, 0.8, 1, 5, 11],
  midback: ['torso', 0.62, 0.9, 1, 5.5, 9],
  traps: ['torso', 0.86, 1.06, 1, 4, 9],
  lowback: ['torso', 0.04, 0.38, 1, 5.5, 8],
  glutes: ['torso', -0.16, 0.12, 1, 6.5, 13],
  abductors: ['torso', -0.06, 0.14, 0, 0, 10],
  quads: ['th', 0.12, 0.86, 1, 3, 9],
  hams: ['th', 0.12, 0.86, -1, 3, 9],
  adductors: ['th', 0.08, 0.55, 0, 0, 7],
  calves: ['sh', 0.06, 0.5, -1, 3, 8.5],
};
const FRONT_SHAPES = {
  chest: ['torso', 0.64, 0.9, 0, 0, 22],
  abs: ['torso', 0.12, 0.56, 0, 0, 10],
  lats: ['torso', 0.4, 0.82, 0, 0, 24],
  glutes: ['torso', -0.04, 0.12, 0, 0, 16],
  abductors: ['hipSide', 0, 0, 0, 0, 0],
  traps: ['torso', 0.9, 1.06, 0, 0, 18],
};

// ---------- desenho ----------
const W = { torso: 21, ua: 10, fa: 8.5, th: 14, sh: 11, foot: 6 };
const f = (n) => Math.round(n * 10) / 10;
const line = (a, b, w, c, extra = '') =>
  `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const circ = (p, r, fill, extra = '') => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" fill="${fill}" ${extra}/>`;
const at = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

function segEnds(g, seg, which) {
  const arm = which === 2 ? g.arm2 : g.arm1, lg = which === 2 ? g.leg2 : g.leg1;
  if (seg === 'ua') return [arm.base, arm.elbow];
  if (seg === 'fa') return [arm.elbow, arm.hand];
  if (seg === 'th') return [lg.base, lg.knee];
  if (seg === 'sh') return [lg.knee, lg.ankle];
  return [g.hip, g.sh];
}

function muscleSVG(g, key, color, which) {
  const table = g.front && FRONT_SHAPES[key] ? FRONT_SHAPES : MUSCLE_SHAPES;
  const s = table[key];
  if (!s) return '';
  const [seg, a, b, side, off, w] = s;
  if (seg === 'hipSide') {
    return [1, -1].map((sd) => circ(add(g.hip, [g.n[0] * 12 * sd, g.n[1] * 12 * sd]), 6, color)).join('');
  }
  if (g.front && seg === 'torso') {
    const p1 = at(g.hip, g.sh, a), p2 = at(g.hip, g.sh, b);
    return line(p1, p2, w, color);
  }
  const [p, q] = segEnds(g, seg, which);
  let dx = q[0] - p[0], dy = q[1] - p[1];
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  const nn = [dy, -dx];
  const o = g.front ? 0 : side * off;
  const p1 = add(at(p, q, a), [nn[0] * o, nn[1] * o]);
  const p2 = add(at(p, q, b), [nn[0] * o, nn[1] * o]);
  return line(p1, p2, w, color);
}

function drawBody(g, opt) {
  const C = opt.colors;
  const out = [];
  const prim = opt.prim || [], sec = opt.sec || [];
  const limbMuscles = (which, segs) => {
    let s = '';
    for (const k of sec) if (segs.includes((g.front && FRONT_SHAPES[k] ? FRONT_SHAPES : MUSCLE_SHAPES)[k]?.[0])) s += muscleSVG(g, k, C.sec, which);
    for (const k of prim) if (segs.includes((g.front && FRONT_SHAPES[k] ? FRONT_SHAPES : MUSCLE_SHAPES)[k]?.[0])) s += muscleSVG(g, k, C.prim, which);
    return s;
  };
  const drawLeg = (lg, skin, which) => {
    let s = '';
    s += line(lg.base, lg.knee, W.th + 2.4, C.outline) + line(lg.knee, lg.ankle, W.sh + 2.4, C.outline) + line(lg.ankle, lg.toe, W.foot + 2.4, C.outline);
    s += line(lg.knee, lg.ankle, W.sh, skin) + line(lg.ankle, lg.toe, W.foot, C.shoe);
    s += line(lg.base, lg.knee, W.th, skin);
    s += line(lg.base, at(lg.base, lg.knee, 0.5), W.th, C.shorts);
    s += limbMuscles(which, ['th', 'sh']);
    return s;
  };
  const drawArm = (arm, skin, which) => {
    let s = '';
    s += line(arm.base, arm.elbow, W.ua + 2.4, C.outline) + line(arm.elbow, arm.hand, W.fa + 2.4, C.outline);
    s += line(arm.base, arm.elbow, W.ua, skin) + line(arm.elbow, arm.hand, W.fa, skin);
    s += line(arm.base, at(arm.base, arm.elbow, 0.3), W.ua, C.shirt);
    s += limbMuscles(which, ['ua', 'fa']);
    if (arm.hasGrip) s += line(arm.hand, arm.grip, 7.4, C.outline) + line(arm.hand, arm.grip, 5, skin);
    s += circ(arm.grip, 4.2, skin, `stroke="${C.outline}" stroke-width="1.2"`);
    return s;
  };
  const torso = () => {
    let s = '';
    const tw = g.front ? 30 : W.torso;
    s += line(g.neck, g.head, 7, C.outline) + line(g.neck, g.head, 4.6, C.skin);
    s += line(g.hip, g.sh, tw + 2.4, C.outline);
    s += line(g.hip, g.sh, tw, C.shirt);
    // shorts na pelve
    s += line(g.hip, at(g.hip, g.sh, 0.1), tw, C.shorts);
    let m = '';
    for (const k of sec) if ((g.front && FRONT_SHAPES[k] ? FRONT_SHAPES : MUSCLE_SHAPES)[k]?.[0] === 'torso' || (g.front && k === 'abductors')) m += muscleSVG(g, k, C.sec, 1);
    for (const k of prim) if ((g.front && FRONT_SHAPES[k] ? FRONT_SHAPES : MUSCLE_SHAPES)[k]?.[0] === 'torso' || (g.front && k === 'abductors')) m += muscleSVG(g, k, C.prim, 1);
    s += m;
    s += circ(g.head, L.HEAD, C.skin, `stroke="${C.outline}" stroke-width="1.4"`);
    // rosto: indicação de direção
    if (!g.front) {
      const eye = add(g.head, add(vec(opt.tAngle + 0, 0), [g.n[0] * 4.5, g.n[1] * 4.5]));
      s += circ(add(eye, [g.u[0] * 1.5, g.u[1] * 1.5]), 1.1, C.outline);
    }
    return s;
  };
  const delts = (which) => {
    let s = '';
    for (const k of sec) if (k === 'delts') s += muscleSVG(g, k, C.sec, which);
    for (const k of prim) if (k === 'delts') s += muscleSVG(g, k, C.prim, which);
    return s;
  };
  if (g.front) {
    out.push(drawLeg(g.leg1, C.skin, 1), drawLeg(g.leg2, C.skin, 2), opt.behindArms || '', torso(), drawArm(g.arm1, C.skin, 1), drawArm(g.arm2, C.skin, 2), delts(1), delts(2));
  } else {
    out.push(drawLeg(g.leg2, C.skin2, 2), drawArm(g.arm2, C.skin2, 2), torso(), opt.mid || '', drawLeg(g.leg1, C.skin, 1), drawArm(g.arm1, C.skin, 1), delts(1));
  }
  return out.join('');
}

// ---------- equipamento na mão / corpo ----------
function gearSVG(g, gear, attach, C, tpl) {
  const hands = [g.arm1.grip];
  if (g.arm2 !== g.arm1) hands.push(g.arm2.grip);
  const pts = attach === 'back' ? [add(g.shP, [g.n[0] * -9 + g.u[0] * -1, g.n[1] * -9 + g.u[1] * -1])]
    : attach === 'front' ? [add(g.shP, [g.n[0] * 9 + g.u[0] * -1, g.n[1] * 9 + g.u[1] * -1])]
    : attach === 'hip' ? [add(g.hip, [g.n[0] * 8, g.n[1] * 8])]
    : attach === 'chest' ? [add(g.shP, [g.n[0] * 15 - g.u[0] * 12, g.n[1] * 15 - g.u[1] * 12])]
    : hands;
  let s = '';
  const plate = (p, r) => circ(p, r, C.plate, `stroke="${C.metal}" stroke-width="2"`) + circ(p, r * 0.32, C.metal);
  for (const p of pts) {
    if (gear === 'bb' || gear === 'sm') s += plate(p, 14);
    else if (gear === 'ez') s += plate(p, 11.5);
    else if (gear === 'db') s += `<rect x="${f(p[0] - 8)}" y="${f(p[1] - 4.5)}" width="16" height="9" rx="3" fill="${C.metal}"/>` + `<rect x="${f(p[0] - 9.5)}" y="${f(p[1] - 6)}" width="5" height="12" rx="2" fill="${C.plate}" stroke="${C.metal}" stroke-width="1"/><rect x="${f(p[0] + 4.5)}" y="${f(p[1] - 6)}" width="5" height="12" rx="2" fill="${C.plate}" stroke="${C.metal}" stroke-width="1"/>`;
    else if (gear === 'bt') s += `<rect x="${f(p[0] - 3.5)}" y="${f(p[1] - 9)}" width="7" height="16" rx="2.5" fill="${C.band2}" opacity=".85"/>`;
    else if (gear === 'pl') s += circ([p[0], p[1] + 6], 11, C.plate, `stroke="${C.metal}" stroke-width="2"`) + circ([p[0], p[1] + 6], 3, C.metal);
    else if (gear === 'gr') s += `<path d="M${f(p[0] - 2)} ${f(p[1] - 10)} L${f(p[0] + 1)} ${f(p[1] + 2)} L${f(p[0] + 7)} ${f(p[1] - 9)}" stroke="${C.metal}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (gear === 'bp') s += `<rect x="${f(p[0] - 9)}" y="${f(p[1] - 10)}" width="18" height="20" rx="5" fill="${C.pack}" stroke="${C.outline}" stroke-width="1.2"/>`;
    if (attach !== 'hands' && attach) break;
  }
  // cabos e elásticos
  if ((gear === 'cb' || gear === 'bd' || gear === 'mb') && tpl.pull) {
    const pulls = Array.isArray(tpl.pull[0]) ? tpl.pull : [tpl.pull];
    pulls.forEach((anchor, i) => {
      const from = tpl.pullFrom === 'ankle' ? g.leg1.ankle : tpl.pullFrom === 'ankle2' ? g.leg2.ankle : (i === 1 ? hands[1] || hands[0] : hands[0]);
      if (gear === 'cb') s += line(from, anchor, 1.6, C.metal) + circ(anchor, 4, C.equip, `stroke="${C.metal}" stroke-width="1.5"`);
      else {
        const mid = at(from, anchor, 0.5);
        s += `<path d="M${f(from[0])} ${f(from[1])} Q${f(mid[0] + 4)} ${f(mid[1] + 4)} ${f(anchor[0])} ${f(anchor[1])}" stroke="${C.band}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      }
    });
  }
  if (gear === 'mb' && tpl.miniband) {
    const k1 = at(g.leg1.base, g.leg1.knee, 0.85), k2 = at(g.leg2.base, g.leg2.knee, 0.85);
    s += line(k1, k2, 3.5, C.band);
  }
  return s;
}

// ---------- props fixos ----------
function propsSVG(list, C) {
  return (list || []).map((pr) => {
    if (pr.r) { const [x, y, w, h] = pr.r; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${pr.rx ?? 2.5}" fill="${pr.fill ? C[pr.fill] : C.equip}" ${pr.op ? `opacity="${pr.op}"` : ''}/>`; }
    if (pr.l) { const [x1, y1, x2, y2] = pr.l; return line([x1, y1], [x2, y2], pr.w || 4, pr.c ? C[pr.c] : C.equip); }
    if (pr.c) { const [x, y, r] = pr.c; return circ([x, y], r, C.equip); }
    if (pr.poly) return `<polygon points="${pr.poly}" fill="${C.equip}"/>`;
    return '';
  }).join('');
}

// ---------- templates de movimento ----------
const ST = { x: 100, y: 99, t: 180, ua: 0, fa: 0, footAt: [103, 174], footAt2: [99, 174], kb: 1, kb2: 1, ft: 90 };
const SEAT = { x: 88, y: 128, t: 180, footAt: [128, 174], kb: 1 };
const LY = { x: 120, y: 124, t: 270, footAt: [150, 174], kb: 1, hd: 0 };
const S = (o) => Object.assign({}, ST, o);
const SE = (o) => Object.assign({}, SEAT, o);
const LYP = (o) => Object.assign({}, LY, o);
const bench = { r: [36, 135, 96, 7] };
const benchLegs = [{ r: [44, 142, 5, 35] }, { r: [118, 142, 5, 35] }];
const seat = [{ r: [66, 136, 40, 7] }, { r: [82, 143, 6, 34] }];
const column = (x) => ({ r: [x - 4, 8, 8, 169], fill: 'equip', op: 0.55 });

const TPL = {
  curl: { A: S({ ua: 4, fa: 12 }), B: S({ ua: 12, fa: 168 }), track: 'hand', pull: [150, 172] },
  curl_alt: { A: S({ ua: 4, fa: 12, ua2: 12, fa2: 160 }), B: S({ ua: 12, fa: 168, ua2: 4, fa2: 12 }), track: 'hand' },
  curl_iso: { A: S({ ua: 6, fa: 88 }), B: S({ ua: 6, fa: 92 }), track: null, pull: [104, 174] },
  concentration: {
    A: SE({ t: 140, ua: 4, fa: 6, footAt: [132, 174] }), B: SE({ t: 140, ua: 4, fa: 150, footAt: [132, 174] }), track: 'hand', props: seat,
  },
  preacher: {
    A: SE({ t: 172, x: 86, handAt: [148, 128], eb: 1, uaL: 1 }), B: SE({ t: 172, x: 86, ua: 58, fa: 168 }), track: 'hand',
    props: [...seat, { l: [104, 92, 132, 118], w: 7 }, { r: [125, 118, 6, 59] }],
  },
  spider: {
    A: { x: 82, y: 122, t: 135, ua: 0, fa: 0, footAt: [52, 174], kb: 1, ft: 90 },
    B: { x: 82, y: 122, t: 135, ua: 2, fa: 150, footAt: [52, 174], kb: 1, ft: 90 },
    track: 'hand', props: [{ l: [74, 136, 128, 82], w: 6 }, { r: [86, 125, 6, 52] }],
  },
  pushdown: { A: S({ t: 172, ua: 2, fa: 150 }), B: S({ t: 172, ua: 2, fa: 4 }), track: 'hand', pull: [134, 14], props: [column(140)] },
  tri_machine: { A: SE({ ua: -6, fa: 120 }), B: SE({ ua: 2, fa: 2 }), track: 'hand', props: [...seat, { r: [58, 70, 8, 70] }] },
  overhead: { A: S({ ua: 176, fa: -12 }), B: S({ ua: 176, fa: 178 }), track: 'hand', pull: [100, 174] },
  skull: {
    A: LYP({ ua: 196, fa: 292 }), B: LYP({ ua: 186, fa: 186 }), track: 'hand', props: [bench, ...benchLegs],
  },
  kickback: { A: S({ t: 118, x: 92, y: 106, ua: -78, fa: 4, footAt: [104, 174], footAt2: [84, 174] }), B: S({ t: 118, x: 92, y: 106, ua: -78, fa: -84, footAt: [104, 174], footAt2: [84, 174] }), track: 'hand' },
  dips: {
    A: { x: 98, y: 96, t: 178, handAt: [104, 98], eb: -1, th: 34, sh: -70, ft: 20 },
    B: { x: 92, y: 122, t: 166, handAt: [104, 98], eb: -1, th: 40, sh: -66, ft: 24 },
    track: 'hip', props: [{ l: [40, 102, 150, 102], w: 5 }, { r: [146, 102, 5, 75] }],
  },
  benchdip: {
    A: { x: 82, y: 116, t: 182, handAt: [72, 126], eb: -1, footAt: [150, 174], kb: -1, ft: 90 },
    B: { x: 84, y: 146, t: 178, handAt: [72, 126], eb: -1, footAt: [150, 174], kb: -1, ft: 90 },
    track: 'hip', props: [{ r: [26, 128, 50, 7] }, { r: [30, 135, 5, 42] }, { r: [66, 135, 5, 42] }],
  },
  pushup: {
    A: { anchor: 'toe', ax: 36, ay: 176, t: 96, th: 276, sh: 276, ft: 12, handAt: [138, 174], eb: -1 },
    B: { anchor: 'toe', ax: 36, ay: 176, t: 108, th: 288, sh: 288, ft: 22, handAt: [138, 174], eb: -1 },
    track: 'head',
  },
  pushup_knee: {
    A: { anchor: 'knee', ax: 76, ay: 172, t: 99, th: 279, sh: 200, ft: 260, handAt: [138, 174], eb: -1 },
    B: { anchor: 'knee', ax: 76, ay: 172, t: 116, th: 296, sh: 200, ft: 260, handAt: [138, 174], eb: -1 },
    track: 'head',
  },
  pushup_incline: {
    A: { anchor: 'toe', ax: 34, ay: 176, t: 114, th: 294, sh: 294, ft: 22, handAt: [140, 136], eb: -1 },
    B: { anchor: 'toe', ax: 34, ay: 176, t: 124, th: 304, sh: 304, ft: 30, handAt: [140, 136], eb: -1 },
    track: 'head', props: [{ r: [128, 139, 46, 38] }],
  },
  pushup_decline: {
    A: { anchor: 'toe', ax: 34, ay: 138, t: 82, th: 262, sh: 262, ft: 0, handAt: [140, 174], eb: -1 },
    B: { anchor: 'toe', ax: 34, ay: 138, t: 94, th: 274, sh: 274, ft: 10, handAt: [140, 174], eb: -1 },
    track: 'head', props: [{ r: [14, 140, 40, 37] }],
  },
  legcurl_prone: {
    A: { x: 86, y: 122, t: 92, th: 270, sh: 270, ft: 0, ua: 6, fa: 60 },
    B: { x: 86, y: 122, t: 92, th: 270, sh: 148, ft: 58, ua: 6, fa: 60 },
    track: 'ankle', props: [{ r: [30, 129, 120, 7] }, { r: [86, 136, 6, 41] }], pad: 'ankleBack',
  },
  legcurl_seated: {
    A: SE({ t: 186, footAt: null, th: 90, sh: 78, ft: 168 }), B: SE({ t: 186, footAt: null, th: 90, sh: -8, ft: 80 }),
    track: 'ankle', props: [...seat, { r: [56, 74, 8, 64] }], pad: 'ankleBack',
  },
  legcurl_stand: {
    A: S({ t: 172, ua: 30, fa: 70, footAt: null, th: 0, sh: 0, footAt2: [99, 174] }),
    B: S({ t: 172, ua: 30, fa: 70, footAt: null, th: 8, sh: -100, ft: -10, footAt2: [99, 174] }),
    track: 'ankle', props: [{ r: [124, 60, 8, 117] }], pad: 'ankleBack',
  },
  hinge: {
    A: { x: 100, y: 99, t: 180, ua: 0, fa: 0, footAt: [104, 174], kb: 1, ft: 90 },
    B: { x: 84, y: 107, t: 96, ua: 0, fa: 0, footAt: [104, 174], kb: 1, ft: 90 },
    track: 'hand',
  },
  goodmorning: {
    A: { x: 100, y: 99, t: 180, handT: [-4, -11], eb: -1, footAt: [104, 174], kb: 1, ft: 90 },
    B: { x: 84, y: 107, t: 100, handT: [-4, -11], eb: -1, footAt: [104, 174], kb: 1, ft: 90 },
    track: 'head', attach: 'back',
  },
  pullthrough: {
    A: { x: 100, y: 99, t: 180, handAt: [102, 112], eb: 1, footAt: [110, 174], footAt2: [92, 174], kb: 1, ft: 90 },
    B: { x: 92, y: 110, t: 110, handAt: [96, 150], eb: 1, footAt: [110, 174], footAt2: [92, 174], kb: 1, ft: 90 },
    track: 'hip', pull: [30, 170], props: [column(28)],
  },
  bridge: {
    A: { x: 106, y: 166, t: 270, ua: 90, fa: 90, footAt: [140, 174], kb: 1, ft: 90 },
    B: { x: 104, y: 134, t: 306, ua: 72, fa: 88, footAt: [140, 174], kb: 1, ft: 90 },
    track: 'hip', attach: 'hip',
  },
  bridge_far: {
    A: { x: 102, y: 166, t: 270, ua: 90, fa: 90, footAt: [158, 174], kb: 1, ft: 70 },
    B: { x: 102, y: 140, t: 300, ua: 72, fa: 88, footAt: [158, 174], kb: 1, ft: 70 },
    track: 'hip',
  },
  bridge_uni: {
    A: { x: 106, y: 166, t: 270, ua: 90, fa: 90, footAt2: [140, 174], kb2: 1, th: 75, sh: 75, ft: 160 },
    B: { x: 104, y: 134, t: 306, ua: 72, fa: 88, footAt2: [140, 174], kb2: 1, th: 120, sh: 120, ft: 200 },
    track: 'hip',
  },
  towelcurl: {
    A: { x: 102, y: 150, t: 290, ua: 90, fa: 90, footAt: [168, 174], kb: 1, ft: 70 },
    B: { x: 104, y: 134, t: 306, ua: 72, fa: 88, footAt: [140, 174], kb: 1, ft: 90 },
    track: 'ankle',
  },
  hipthrust: {
    A: { x: 96, y: 160, t: 238, ua: 120, fa: 90, footAt: [136, 174], kb: 1, ft: 90 },
    B: { x: 102, y: 128, t: 272, ua: 120, fa: 90, footAt: [136, 174], kb: 1, ft: 90 },
    track: 'hip', attach: 'hip', props: [{ r: [18, 134, 40, 7] }, { r: [24, 141, 5, 36] }, { r: [48, 141, 5, 36] }],
  },
  nordic: {
    A: { anchor: 'knee', ax: 78, ay: 170, t: 180, th: 0, sh: -90, ft: -90, ua: 30, fa: 60 },
    B: { anchor: 'knee', ax: 78, ay: 170, t: 128, th: -52, sh: -90, ft: -90, ua: 100, fa: 110 },
    track: 'head', props: [{ r: [22, 166, 20, 8], fill: 'pack' }],
  },
  legext: {
    A: SE({ t: 188, footAt: null, th: 90, sh: 6, ft: 96 }), B: SE({ t: 188, footAt: null, th: 90, sh: 84, ft: 174 }),
    track: 'ankle', props: [...seat, { r: [56, 74, 8, 64] }], pad: 'ankleFront',
  },
  squat: {
    A: S({ handT: [-4, -11], eb: -1, footAt: [108, 174], footAt2: [104, 174] }),
    B: S({ x: 80, y: 136, t: 140, handT: [-4, -11], eb: -1, footAt: [108, 174], footAt2: [104, 174] }),
    track: 'hip', attach: 'back',
  },
  squat_front: {
    A: S({ handT: [-3, 13], eb: 1, footAt: [108, 174], footAt2: [104, 174] }),
    B: S({ x: 86, y: 138, t: 158, handT: [-3, 13], eb: 1, footAt: [108, 174], footAt2: [104, 174] }),
    track: 'hip', attach: 'front',
  },
  squat_goblet: {
    A: S({ handT: [-14, 13], eb: 1, footAt: [108, 174], footAt2: [104, 174] }),
    B: S({ x: 84, y: 138, t: 154, handT: [-14, 13], eb: 1, footAt: [108, 174], footAt2: [104, 174] }),
    track: 'hip',
  },
  squat_air: {
    A: S({ ua: 8, fa: 8, footAt: [108, 174], footAt2: [104, 174] }),
    B: S({ x: 80, y: 136, t: 142, ua: 96, fa: 92, footAt: [108, 174], footAt2: [104, 174] }),
    track: 'hip',
  },
  squat_jump: {
    A: S({ x: 80, y: 136, t: 142, ua: -30, fa: -20, footAt: [108, 174], footAt2: [104, 174] }),
    B: S({ x: 100, y: 84, t: 178, ua: 160, fa: 170, footAt: [104, 160], footAt2: [100, 158], ft: 40 }),
    track: 'hip',
  },
  wallsit: {
    A: S({ x: 62, y: 130, t: 180, ua: 88, fa: 90, footAt: [104, 174], footAt2: [100, 174] }),
    B: S({ x: 62, y: 130, t: 180, ua: 92, fa: 92, footAt: [104, 174], footAt2: [100, 174] }),
    track: null, props: [{ r: [40, 20, 9, 157] }],
  },
  legpress: {
    A: { x: 72, y: 142, t: 238, ua: 340, fa: 20, footAt: [150, 92], kb: -1, ft: 180 },
    B: { x: 72, y: 142, t: 238, ua: 340, fa: 20, footAt: [118, 122], kb: -1, ft: 180 },
    track: 'ankle', props: [{ l: [20, 120, 70, 156], w: 8 }, { r: [40, 150, 70, 8] }, { l: [96, 170, 176, 92], w: 3, c: 'metal' }], plate: true,
  },
  hack: {
    A: { x: 92, y: 98, t: 192, handT: [-2, -10], eb: -1, footAt: [110, 174], kb: 1, ft: 90 },
    B: { x: 74, y: 132, t: 196, handT: [-2, -10], eb: -1, footAt: [110, 174], kb: 1, ft: 90 },
    track: 'hip', props: [{ l: [52, 176, 92, 26], w: 3, c: 'metal' }, { l: [82, 140, 98, 58], w: 7 }, { r: [92, 174, 40, 5] }],
  },
  lunge: {
    A: { x: 94, y: 102, t: 180, ua: 0, fa: 0, footAt: [128, 174], kb: 1, footAt2: [62, 174], kb2: 1, ft: 90, ft2: 40 },
    B: { x: 92, y: 136, t: 178, ua: 0, fa: 0, footAt: [128, 174], kb: 1, footAt2: [62, 174], kb2: 1, ft: 90, ft2: 30 },
    track: 'hip',
  },
  bulgarian: {
    A: { x: 100, y: 104, t: 180, ua: 0, fa: 0, footAt: [124, 174], kb: 1, footAt2: [56, 138], kb2: 1, ft: 90, ft2: 340 },
    B: { x: 94, y: 134, t: 168, ua: 0, fa: 0, footAt: [124, 174], kb: 1, footAt2: [56, 138], kb2: 1, ft: 90, ft2: 330 },
    track: 'hip', props: [{ r: [26, 142, 44, 7] }, { r: [30, 149, 5, 28] }, { r: [62, 149, 5, 28] }],
  },
  stepup: {
    A: { x: 92, y: 106, t: 174, ua: 0, fa: 0, footAt: [118, 146], kb: 1, footAt2: [82, 174], kb2: 1, ft: 90, ft2: 90 },
    B: { x: 112, y: 72, t: 180, ua: 0, fa: 0, footAt: [118, 146], kb: 1, footAt2: [130, 120], kb2: 1, ft: 90, ft2: 90 },
    track: 'hip', props: [{ r: [104, 149, 56, 28] }],
  },
  pistol: {
    A: S({ ua: 90, fa: 90, footAt: [106, 174], th2: 0, sh2: 0, footAt2: null }),
    B: S({ x: 84, y: 140, t: 148, ua: 96, fa: 94, footAt: [106, 174], footAt2: null, th2: 82, sh2: 86, ft2: 176 }),
    track: 'hip',
  },
  backext: {
    A: { anchor: 'ankle', ax: 34, ay: 150, t: 30, th: -60, sh: -60, ft: 30, ua: 30, fa: 40 },
    B: { anchor: 'ankle', ax: 34, ay: 150, t: 120, th: -60, sh: -60, ft: 30, ua: 150, fa: 110 },
    track: 'head', props: [{ l: [88, 130, 106, 120], w: 7 }, { l: [97, 126, 97, 177], w: 4 }, { l: [30, 177, 92, 128], w: 3, c: 'metal' }, { r: [22, 154, 18, 5] }],
  },
  superman: {
    A: { x: 88, y: 166, t: 90, ua: 90, fa: 90, th: 270, sh: 270, ft: 0 },
    B: { x: 88, y: 168, t: 80, ua: 76, fa: 76, th: 280, sh: 282, ft: 10 },
    track: null,
  },
  birddog: {
    A: { x: 72, y: 128, t: 90, ua: 0, fa: 0, th: 0, sh: -90, ft: -90, ua2: 0, fa2: 0, th2: 0, sh2: -90, ft2: -90 },
    B: { x: 72, y: 128, t: 90, ua: 0, fa: 0, th: -90, sh: -90, ft: -90, ua2: 92, fa2: 92, th2: 0, sh2: -90, ft2: -90 },
    track: null,
  },
  donkey: {
    A: { x: 72, y: 128, t: 90, ua: 0, fa: 0, th: 0, sh: -90, ft: -90, th2: 0, sh2: -90, ft2: -90 },
    B: { x: 72, y: 128, t: 90, ua: 0, fa: 0, th: -112, sh: 176, ft: 90, th2: 0, sh2: -90, ft2: -90 },
    track: 'ankle', pullFrom: 'ankle', pull: [110, 172],
  },
  kick_machine: {
    A: { x: 72, y: 120, t: 96, ua: 6, fa: 20, th: 4, sh: -70, ft: 200, th2: 0, sh2: -85, ft2: -90 },
    B: { x: 72, y: 120, t: 96, ua: 6, fa: 20, th: -96, sh: -60, ft: 200, th2: 0, sh2: -85, ft2: -90 },
    track: 'ankle', props: [{ r: [84, 124, 50, 7] }, { r: [104, 131, 6, 46] }, { r: [52, 148, 30, 6] }],
  },
  kick_cable: {
    A: S({ t: 170, ua: 40, fa: 80, footAt: null, th: 2, sh: 2, footAt2: [99, 174] }),
    B: S({ t: 166, ua: 40, fa: 80, footAt: null, th: -40, sh: -36, ft: 60, footAt2: [99, 174] }),
    track: 'ankle', pullFrom: 'ankle', pull: [146, 170], props: [column(150)],
  },
  row_bent: {
    A: { x: 86, y: 106, t: 118, handT: [-30, 48], eb: -1, footAt: [104, 174], kb: 1, ft: 90 },
    B: { x: 86, y: 106, t: 118, handT: [-36, 14], eb: -1, footAt: [104, 174], kb: 1, ft: 90 },
    track: 'hand',
  },
  row_tbar: {
    A: { x: 86, y: 106, t: 124, handT: [-30, 46], eb: -1, footAt: [104, 174], footAt2: [98, 174], kb: 1, ft: 90 },
    B: { x: 86, y: 106, t: 124, handT: [-34, 14], eb: -1, footAt: [104, 174], footAt2: [98, 174], kb: 1, ft: 90 },
    track: 'hand', tbar: true,
  },
  row_one: {
    A: { x: 82, y: 104, t: 100, handT: [-12, 52], eb: -1, handAt2: [134, 138], eb2: -1, footAt: [92, 174], footAt2: [66, 174], kb: 1, ft: 90 },
    B: { x: 82, y: 104, t: 100, handT: [-34, 12], eb: -1, handAt2: [134, 138], eb2: -1, footAt: [92, 174], footAt2: [66, 174], kb: 1, ft: 90 },
    track: 'hand', props: [{ r: [112, 140, 60, 7] }, { r: [120, 147, 5, 30] }, { r: [160, 147, 5, 30] }],
  },
  row_seated: {
    A: { x: 70, y: 160, t: 168, handT: [2, 54], eb: -1, th: 86, sh: 88, ft: 180 },
    B: { x: 70, y: 160, t: 186, handT: [-26, 12], eb: -1, th: 86, sh: 88, ft: 180 },
    track: 'hand', pull: [176, 130], props: [{ r: [40, 167, 70, 10] }, column(180), { r: [146, 150, 8, 27] }],
  },
  row_machine: {
    A: SE({ t: 172, handT: [-2, 54], eb: -1 }), B: SE({ t: 180, handT: [-26, 12], eb: -1 }), track: 'hand',
    props: [...seat, { r: [128, 72, 8, 50] }, { r: [124, 60, 6, 117], op: 0.5 }],
  },
  inverted_row: {
    A: { anchor: 'ankle', ax: 176, ay: 172, t: 262, th: 82, sh: 82, ft: 172, handAt: [54, 100], eb: 1 },
    B: { anchor: 'ankle', ax: 176, ay: 172, t: 245, th: 65, sh: 65, ft: 155, handAt: [54, 100], eb: 1 },
    track: 'head', props: [{ l: [30, 100, 76, 100], w: 4, c: 'metal' }, { r: [28, 100, 5, 77] }],
  },
  facepull: {
    A: S({ t: 178, handAt: [152, 52], eb: 1, footAt2: [92, 174] }), B: S({ t: 182, handAt: [110, 38], eb: -1, footAt2: [92, 174] }),
    track: 'hand', pull: [176, 46], props: [column(180)],
  },
  shrug: { A: S({ ua: 2, fa: 2, sup: 0 }), B: S({ ua: 2, fa: 2, sup: 7 }), track: null },
  pulldown: {
    A: SE({ x: 88, handAt: [94, 18], eb: -1, footAt: [124, 174] }), B: SE({ x: 88, t: 172, handAt: [100, 70], eb: -1, footAt: [124, 174] }),
    track: 'hand', pull: [94, 6], props: [...seat, { r: [104, 118, 18, 7], rx: 3 }, column(60)], lpbar: true,
  },
  pulldown_kneel: {
    A: { anchor: 'knee', ax: 104, ay: 170, t: 180, th: 0, sh: -90, ft: -90, handAt: [102, 30], eb: -1 },
    B: { anchor: 'knee', ax: 104, ay: 170, t: 172, th: 0, sh: -90, ft: -90, handAt: [110, 92], eb: -1 },
    track: 'hand', pull: [104, 8], props: [{ r: [60, 4, 90, 6] }],
  },
  pullup: {
    A: { x: 98, y: 146, t: 180, handAt: [100, 36], eb: -1, th: 14, sh: -20, ft: 60 },
    B: { x: 96, y: 110, t: 172, handAt: [100, 36], eb: -1, th: 18, sh: -24, ft: 60 },
    track: 'head', props: [{ l: [40, 36, 160, 36], w: 4, c: 'metal' }, { r: [40, 36, 5, 141] }, { r: [155, 36, 5, 141] }],
  },
  straight_pd: {
    A: S({ t: 166, ua: 148, fa: 150 }), B: S({ t: 166, ua: 6, fa: 4 }), track: 'hand', pull: [162, 18], props: [column(168)],
  },
  pullover: {
    A: LYP({ ua: 290, fa: 284 }), B: LYP({ ua: 186, fa: 184 }), track: 'hand', props: [bench, ...benchLegs],
  },
  row_cable_one: {
    A: S({ t: 174, handAt: [150, 106], eb: -1, footAt2: [86, 174] }), B: S({ t: 176, handAt: [90, 112], eb: -1, footAt2: [86, 174] }),
    track: 'hand', pull: [176, 108], props: [column(180)],
  },
  bench: {
    A: LYP({ handAt: [70, 108], uaL: 0.55, eb: -1 }), B: LYP({ handAt: [68, 66], uaL: 1, eb: -1 }),
    track: 'hand', props: [bench, ...benchLegs],
  },
  bench_incline: {
    A: { x: 112, y: 132, t: 236, footAt: [150, 174], kb: 1, handAt: [86, 76], uaL: 0.55, eb: -1, hd: 0 },
    B: { x: 112, y: 132, t: 236, footAt: [150, 174], kb: 1, handAt: [78, 32], uaL: 1, eb: -1, hd: 0 },
    track: 'hand', props: [{ l: [60, 104, 108, 140], w: 7 }, { r: [100, 140, 30, 7] }, { r: [110, 147, 5, 30] }, { r: [64, 108, 5, 69] }],
  },
  bench_decline: {
    A: { x: 116, y: 116, t: 296, th: 60, sh: -10, ft: 80, handAt: [80, 106], uaL: 0.55, eb: -1 },
    B: { x: 116, y: 116, t: 296, th: 60, sh: -10, ft: 80, handAt: [76, 64], uaL: 1, eb: -1 },
    track: 'hand', props: [{ l: [50, 148, 124, 116], w: 7 }, { r: [56, 150, 5, 27] }, { r: [114, 124, 5, 53] }],
  },
  floorpress: {
    A: { x: 116, y: 166, t: 270, footAt: [150, 174], kb: 1, handAt: [70, 144], uaL: 0.55, eb: -1 },
    B: { x: 116, y: 166, t: 270, footAt: [150, 174], kb: 1, handAt: [66, 110], uaL: 1, eb: -1 },
    track: 'hand',
  },
  chestpress: {
    A: SE({ handT: [-3, 22], eb: -1 }), B: SE({ handT: [-3, 54], eb: -1 }), track: 'hand',
    props: [...seat, { r: [62, 62, 8, 76] }, { r: [140, 50, 6, 127], op: 0.5 }],
  },
  // vista frontal
  fly: {
    A: { view: 'front', x: 100, y: 118, t: 180, ua: 92, fa: 100, th: 6, sh: 0 },
    B: { view: 'front', x: 100, y: 118, t: 180, ua: 160, fa: 170, uaL: 0.55, faL: 0.75, th: 6, sh: 0 },
    track: 'hand', props: [{ r: [86, 56, 28, 72], rx: 5, op: 0.6 }], hideLegs: false,
  },
  crossover_high: {
    A: { view: 'front', x: 100, y: 99, t: 180, ua: 118, fa: 120, th: 8, sh: 4 },
    B: { view: 'front', x: 100, y: 99, t: 180, ua: 24, fa: -28, uaL: 0.85, th: 8, sh: 4 },
    track: 'hand', pull: [[176, 22], [24, 22]], props: [column(180), column(20)],
  },
  crossover_low: {
    A: { view: 'front', x: 100, y: 99, t: 180, ua: 44, fa: 40, th: 8, sh: 4 },
    B: { view: 'front', x: 100, y: 99, t: 180, ua: 150, fa: 196, uaL: 0.7, th: 8, sh: 4 },
    track: 'hand', pull: [[176, 170], [24, 170]], props: [column(180), column(20)],
  },
  peckdeck: {
    A: { view: 'front', x: 100, y: 126, t: 180, ua: 92, fa: 180, th: 10, sh: 0, thL: 0.55 },
    B: { view: 'front', x: 100, y: 126, t: 180, ua: 140, fa: 180, uaL: 0.55, th: 10, sh: 0, thL: 0.55 },
    track: 'hand', props: [{ r: [86, 60, 28, 72], rx: 5, op: 0.6 }, { r: [80, 130, 40, 7] }],
  },
  abductor: {
    A: { view: 'front', x: 100, y: 120, t: 180, ua: 20, fa: 10, th: 8, sh: -6, thL: 0.55 },
    B: { view: 'front', x: 100, y: 120, t: 180, ua: 20, fa: 10, th: 36, sh: -24, thL: 0.55 },
    track: null, props: [{ r: [80, 126, 40, 7] }, { r: [86, 60, 28, 66], rx: 5, op: 0.6 }],
  },
  abd_cable: {
    A: { view: 'front', x: 100, y: 99, t: 180, ua: 40, fa: 30, ua2: 10, fa2: 6, th: 2, sh: 0, th2: 4, sh2: 0 },
    B: { view: 'front', x: 100, y: 99, t: 180, ua: 40, fa: 30, ua2: 10, fa2: 6, th: 40, sh: 40, th2: 4, sh2: 0 },
    track: 'ankle', pullFrom: 'ankle', pull: [36, 170], props: [column(30)],
  },
  side_leg: {
    A: { view: 'front', x: 100, y: 99, t: 180, ua: 6, fa: 2, ua2: 46, fa2: 46, th: 4, sh: 0, th2: 4, sh2: 0 },
    B: { view: 'front', x: 100, y: 99, t: 180, ua: 6, fa: 2, ua2: 46, fa2: 46, th: 42, sh: 42, th2: 4, sh2: 0 },
    track: 'ankle', props: [{ r: [26, 70, 6, 107] }],
  },
  side_abd: {
    A: { view: 'front', x: 112, y: 162, t: 270, ua: 0, fa: -60, ua2: 0, fa2: 0, th: 0, sh: 0, th2: 0, sh2: 0 },
    B: { view: 'front', x: 112, y: 162, t: 270, ua: 0, fa: -60, ua2: 0, fa2: 0, th: 36, sh: 36, th2: 0, sh2: 0 },
    track: 'ankle',
  },
  fire_hydrant: {
    A: { view: 'front', x: 100, y: 120, t: 180, tL: 0.45, ua: 4, fa: 0, th: 2, sh: 0, shL: 0.35, th2: 2, sh2: 0, shL2: 0.35 },
    B: { view: 'front', x: 100, y: 120, t: 180, tL: 0.45, ua: 4, fa: 0, th: 74, sh: 2, shL: 0.35, th2: 2, sh2: 0, shL2: 0.35 },
    track: 'knee',
  },
  sumo: {
    A: { view: 'front', anchor: 'ankle', ay: 174, x: 100, y: 99, t: 180, ua: 10, fa: -24, th: 22, sh: 2 },
    B: { view: 'front', anchor: 'ankle', ay: 174, x: 100, y: 99, t: 180, ua: 10, fa: -24, th: 70, sh: -2 },
    track: 'hip',
  },
  lat_walk: {
    A: { view: 'front', x: 100, y: 104, t: 180, ua: 20, fa: 60, th: 10, sh: -6, th2: 10, sh2: -6 },
    B: { view: 'front', x: 108, y: 104, t: 180, ua: 20, fa: 60, th: 26, sh: 0, th2: 6, sh2: -12 },
    track: 'hip', miniband: true,
  },
  lat_lunge: {
    A: { view: 'front', x: 100, y: 101, t: 180, ua: 6, fa: 2, th: 22, sh: 22, th2: 22, sh2: 22 },
    B: { view: 'front', x: 124, y: 124, t: 176, ua: 6, fa: 2, th: 34, sh: -12, th2: 60, sh2: 60 },
    track: 'hip',
  },
  calf_stand: {
    A: S({ anchor: 'toe', ax: 112, ay: 176, ft: 90, footAt: null, footAt2: null, ua: 2, fa: 2 }),
    B: S({ anchor: 'toe', ax: 112, ay: 176, ft: 42, footAt: null, footAt2: null, ua: 2, fa: 2 }),
    track: 'head',
  },
  calf_step: {
    A: S({ anchor: 'toe', ax: 112, ay: 156, ft: 118, footAt: null, footAt2: null, ua: 20, fa: 60 }),
    B: S({ anchor: 'toe', ax: 112, ay: 156, ft: 42, footAt: null, footAt2: null, ua: 20, fa: 60 }),
    track: 'head', props: [{ r: [104, 158, 50, 19] }],
  },
  calf_bent: {
    A: S({ anchor: 'toe', ax: 112, ay: 176, ft: 90, footAt: null, footAt2: null, th: 22, sh: -12, t: 172, ua: 30, fa: 80 }),
    B: S({ anchor: 'toe', ax: 112, ay: 176, ft: 44, footAt: null, footAt2: null, th: 22, sh: -12, t: 172, ua: 30, fa: 80 }),
    track: 'head',
  },
  calf_seated: {
    A: { anchor: 'toe', ax: 132, ay: 176, x: 88, y: 128, t: 180, th: 84, sh: 2, ft: 92, ua: 40, fa: 90 },
    B: { anchor: 'toe', ax: 132, ay: 176, x: 88, y: 128, t: 180, th: 76, sh: 2, ft: 44, ua: 40, fa: 90 },
    track: 'knee', props: [{ r: [66, 138, 40, 6] }, { r: [82, 144, 6, 33] }], pad: 'knee',
  },
  calf_legpress: {
    A: { x: 72, y: 142, t: 238, ua: 340, fa: 20, th: 60, sh: 60, ft: 150 },
    B: { x: 72, y: 142, t: 238, ua: 340, fa: 20, th: 60, sh: 60, ft: 106 },
    track: 'ankle', props: [{ l: [20, 120, 70, 156], w: 8 }, { r: [40, 150, 70, 8] }, { l: [96, 170, 176, 92], w: 3, c: 'metal' }], plate: true,
  },
};
// aliases
TPL.squat_band = Object.assign({}, TPL.squat_air, { pull: [108, 174] });
TPL.squat_smith = Object.assign({}, TPL.squat, { props: [{ l: [96, 20, 96, 177], w: 3, c: 'metal' }, { l: [112, 20, 112, 177], w: 3, c: 'metal' }] });
TPL.lunge_smith = Object.assign({}, TPL.lunge, { attach: 'back', A: Object.assign({}, TPL.lunge.A, { ua: null, fa: null, handT: [-4, -11], eb: -1 }), B: Object.assign({}, TPL.lunge.B, { ua: null, fa: null, handT: [-4, -11], eb: -1 }), props: [{ l: [82, 20, 82, 177], w: 3, c: 'metal' }, { l: [104, 20, 104, 177], w: 3, c: 'metal' }] });
TPL.calf_machine = Object.assign({}, TPL.calf_stand, { props: [{ r: [104, 168, 30, 9] }], shoulderPad: true });
TPL.calf_smith = Object.assign({}, TPL.calf_stand, { attach: 'back', A: Object.assign({}, TPL.calf_stand.A, { handT: [-4, -11], eb: -1 }), B: Object.assign({}, TPL.calf_stand.B, { handT: [-4, -11], eb: -1 }), props: [{ r: [104, 168, 30, 9] }, { l: [88, 10, 88, 177], w: 3, c: 'metal' }] });
TPL.calf_hack = Object.assign({}, TPL.calf_stand, { props: [{ r: [104, 168, 30, 9] }, { l: [72, 176, 92, 26], w: 3, c: 'metal' }], shoulderPad: true });
TPL.calf_iso = Object.assign({}, TPL.calf_stand, { A: TPL.calf_stand.B, track: null });
TPL.fly_floor = Object.assign({}, TPL.fly, { props: [] });
TPL.overhead_one = { A: S({ ua: 176, fa: -12, ua2: 30, fa2: 80 }), B: S({ ua: 176, fa: 178, ua2: 30, fa2: 80 }), track: 'hand' };
TPL.goodmorning_bw = TPL.goodmorning;
// ombros
const backrest = { r: [62, 62, 8, 76] };
TPL.press = { A: SE({ handAt: [108, 72], eb: -1 }), B: SE({ handAt: [96, 20], eb: -1 }), track: 'hand', props: [...seat, backrest] };
TPL.press_arnold = { A: SE({ handAt: [102, 66], eb: -1 }), B: SE({ handAt: [96, 20], eb: -1 }), track: 'hand', props: [...seat, backrest] };
TPL.lat_raise = {
  A: { view: 'front', x: 100, y: 99, t: 180, ua: 8, fa: 6, th: 4, sh: 0 },
  B: { view: 'front', x: 100, y: 99, t: 180, ua: 86, fa: 94, th: 4, sh: 0 }, track: 'hand',
};
TPL.lat_raise_cable = {
  A: { view: 'front', x: 100, y: 99, t: 180, ua: -10, fa: -14, ua2: 28, fa2: -40, th: 4, sh: 0 },
  B: { view: 'front', x: 100, y: 99, t: 180, ua: 84, fa: 90, ua2: 28, fa2: -40, th: 4, sh: 0 },
  track: 'hand', pull: [30, 172], props: [column(24)],
};
TPL.front_raise = { A: S({ ua: 4, fa: 4 }), B: S({ ua: 90, fa: 94 }), track: 'hand' };
TPL.rev_fly = {
  A: { x: 86, y: 106, t: 106, ua: 4, fa: 6, uaL: 0.85, faL: 0.9, footAt: [104, 174], kb: 1, ft: 90 },
  B: { x: 86, y: 106, t: 106, ua: -40, fa: -50, uaL: 0.45, faL: 0.5, footAt: [104, 174], kb: 1, ft: 90 }, track: 'hand',
};
TPL.rev_fly_machine = {
  A: { view: 'front', x: 100, y: 126, t: 180, ua: 140, fa: 150, uaL: 0.5, faL: 0.7, th: 10, sh: 0, thL: 0.55 },
  B: { view: 'front', x: 100, y: 126, t: 180, ua: 92, fa: 96, th: 10, sh: 0, thL: 0.55 },
  track: 'hand', props: [{ r: [80, 130, 40, 7] }, { r: [96, 56, 8, 74] }],
};
TPL.upright_row = { A: S({ handAt: [106, 112], eb: 1 }), B: S({ handAt: [108, 58], eb: -1 }), track: 'hand' };
// antebraço
TPL.wrist_curl = {
  A: SE({ t: 140, ua: 0, fa: 90, hw: -55, footAt: [128, 174] }), B: SE({ t: 140, ua: 0, fa: 90, hw: 45, footAt: [128, 174] }),
  track: 'hand', props: seat,
};
TPL.wrist_curl_rev = Object.assign({}, TPL.wrist_curl, {
  A: SE({ t: 140, ua: 0, fa: 90, hw: -55, footAt: [128, 174] }), B: SE({ t: 140, ua: 0, fa: 90, hw: 25, footAt: [128, 174] }),
});
TPL.farmer = {
  A: S({ ua: 2, fa: 2, footAt: [118, 174], footAt2: [84, 174], ft2: 60 }),
  B: S({ ua: -2, fa: -2, footAt: [84, 174], footAt2: [118, 174], ft: 60, ft2: 90 }), track: null,
};
TPL.plate_pinch = { A: S({ ua: 2, fa: 2 }), B: S({ ua: 2, fa: 2 }), track: null };
TPL.dead_hang = { A: TPL.pullup.A, B: TPL.pullup.A, track: null, props: TPL.pullup.props };
TPL.gripper = { A: S({ ua: 8, fa: 100, hw: 0 }), B: S({ ua: 8, fa: 104, hw: 10 }), track: null };
// abdômen (usado nos exercícios criados pela pessoa)
TPL.crunch = {
  A: { x: 110, y: 166, t: 270, ua: 100, fa: 100, footAt: [146, 174], kb: 1, ft: 90 },
  B: { x: 110, y: 166, t: 236, ua: 70, fa: 74, footAt: [146, 174], kb: 1, ft: 90 }, track: 'head',
};
// abdômen (catálogo)
TPL.plank = {
  A: { anchor: 'toe', ax: 22, ay: 176, t: 104, th: 284, sh: 284, ft: 14, handAt: [172, 174], eb: -1 },
  B: { anchor: 'toe', ax: 22, ay: 176, t: 103, th: 283, sh: 283, ft: 14, handAt: [172, 174], eb: -1 },
  track: null,
};
TPL.leg_raise = {
  A: { x: 104, y: 166, t: 270, ua: 90, fa: 90, th: 92, sh: 92, ft: 178 },
  B: { x: 104, y: 166, t: 270, ua: 90, fa: 90, th: 178, sh: 178, ft: 92 },
  track: 'ankle',
};
TPL.hanging_raise = {
  A: { x: 98, y: 146, t: 180, handAt: [100, 36], eb: -1, th: 4, sh: 0, ft: 80 },
  B: { x: 98, y: 146, t: 176, handAt: [100, 36], eb: -1, th: 92, sh: 92, ft: 170 },
  track: 'ankle', props: TPL.pullup.props,
};
TPL.bicycle = {
  A: { x: 112, y: 166, t: 242, handT: [8, -2], eb: 1, th: 205, sh: 80, ft: 170, th2: 100, sh2: 100, ft2: 190 },
  B: { x: 112, y: 166, t: 242, handT: [8, -2], eb: 1, th: 100, sh: 100, ft: 190, th2: 205, sh2: 80, ft2: 170 },
  track: 'knee',
};
TPL.mountain = {
  A: { anchor: 'toe', ax: 30, ay: 176, t: 108, th: 288, sh: 288, ft: 22, th2: 288, sh2: 288, ft2: 22, handAt: [138, 174], eb: -1 },
  B: { anchor: 'toe', ax: 30, ay: 176, t: 108, th: 288, sh: 288, ft: 22, th2: 76, sh2: -78, ft2: 10, handAt: [138, 174], eb: -1 },
  track: null,
};
TPL.cable_crunch = {
  A: { anchor: 'knee', ax: 92, ay: 172, t: 176, th: 0, sh: -90, ft: -90, handT: [6, 9], eb: 1 },
  B: { anchor: 'knee', ax: 92, ay: 172, t: 118, th: 0, sh: -90, ft: -90, handT: [6, 9], eb: 1 },
  track: 'head', pull: [150, 10], props: [{ r: [154, 8, 8, 169], fill: 'equip', op: 0.55 }],
};
TPL.dead_bug = {
  A: { x: 108, y: 166, t: 270, ua: 182, fa: 182, th: 182, sh: 92, ft: 178, ua2: 182, fa2: 182, th2: 182, sh2: 92, ft2: 178 },
  B: { x: 108, y: 166, t: 270, ua: 182, fa: 182, th: 100, sh: 100, ft: 188, ua2: 262, fa2: 262, th2: 182, sh2: 92, ft2: 178 },
  track: 'ankle',
};

// ---------- renderização ----------
function poseAt(tpl, k) {
  const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  return solve(mix(tpl.A, tpl.B, e));
}

function extras(g, tpl, C) {
  let s = '';
  if (tpl.pad === 'ankleBack' || tpl.pad === 'ankleFront') {
    const lg = g.leg1;
    const dx = lg.ankle[0] - lg.knee[0], dy = lg.ankle[1] - lg.knee[1], len = Math.hypot(dx, dy);
    const sg = tpl.pad === 'ankleBack' ? -1 : 1;
    const p = add(at(lg.knee, lg.ankle, 0.88), [(dy / len) * 10 * sg, (-dx / len) * 10 * sg]);
    s += circ(p, 6.5, C.pad, `stroke="${C.metal}" stroke-width="1.2"`);
  }
  if (tpl.pad === 'knee') s += circ(add(g.leg1.knee, [0, -10]), 6, C.pad, `stroke="${C.metal}" stroke-width="1.2"`);
  if (tpl.plate) {
    const a = g.leg1.toe, b = g.leg1.ankle;
    const c = at(a, b, 0.5);
    s += line(add(c, [-14, -14]), add(c, [12, 12]), 5, C.metal);
  }
  if (tpl.shoulderPad) s += line(add(g.shP, [-8, -8]), add(g.shP, [10, -8]), 7, C.pad) + line(add(g.shP, [10, -8]), [140, g.shP[1] - 8], 3, C.metal);
  if (tpl.lpbar) s += line(add(g.arm1.hand, [-14, 0]), add(g.arm1.hand, [14, 0]), 3, C.metal);
  if (tpl.tbar) s += line([30, 176], g.arm1.hand, 3, C.metal) + circ(add(g.arm1.hand, [10, 4]), 9, C.plate, `stroke="${C.metal}" stroke-width="1.6"`);
  return s;
}

function trackPoint(g, track) {
  if (track === 'hand') return g.arm1.hand;
  if (track === 'hip') return g.hip;
  if (track === 'head') return g.head;
  if (track === 'ankle') return g.leg1.ankle;
  if (track === 'knee') return g.leg1.knee;
  return null;
}

const DEFAULT_COLORS = {
  skin: 'var(--fig-skin)', skin2: 'var(--fig-skin2)', outline: 'var(--fig-line)', shirt: 'var(--fig-shirt)', shorts: 'var(--fig-shorts)', shoe: 'var(--fig-shoe)',
  prim: 'var(--muscle)', sec: 'var(--muscle2)', metal: 'var(--fig-metal)', plate: 'var(--fig-plate)', equip: 'var(--fig-equip)', band: 'var(--fig-band)', band2: 'var(--fig-band2)',
  pack: 'var(--fig-pack)', pad: 'var(--fig-pad)', floor: 'var(--fig-floor)', track: 'var(--fig-track)',
};

function frameSVG(tpl, k, opt) {
  const C = DEFAULT_COLORS;
  const g = poseAt(tpl, k);
  const attach = tpl.attach && ['bb', 'sm', 'bp', 'ez'].includes(opt.gear) ? tpl.attach : opt.gear === 'bp' && tpl.attach ? tpl.attach : 'hands';
  const gear = opt.gear === 'mc' || opt.gear === 'bw' ? '' : opt.gear;
  const gearS = gearSVG(g, gear, attach === 'hip' && !['bb', 'bp'].includes(opt.gear) ? 'none' : attach, C, tpl);
  const body = drawBody(g, { colors: C, prim: opt.prim, sec: opt.sec, tAngle: tpl.A.t, mid: '' });
  return { g, svg: body + extras(g, tpl, C) + gearS };
}

function render(ex, opts = {}) {
  const tpl = TPL[ex.tpl] || TPL.curl;
  const C = DEFAULT_COLORS;
  const prim = ex.pk || [], sec = ex.sk || [];
  const gear = ex.gear;
  const base = `<rect x="0" y="0" width="200" height="200" fill="var(--fig-bg)"/>` + line([6, FLOOR + 2], [194, FLOOR + 2], 2, C.floor) + propsSVG(tpl.props, C);
  if (opts.frame != null) {
    const fr = frameSVG(tpl, opts.frame, { prim, sec, gear });
    return fr.svg;
  }
  const a = frameSVG(tpl, 0, { prim, sec, gear });
  const b = frameSVG(tpl, 1, { prim, sec, gear });
  let trail = '';
  if (tpl.track) {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const g = poseAt(tpl, i / 12); pts.push(trackPoint(g, tpl.track)); }
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('');
    const p1 = pts[pts.length - 2], p2 = pts[pts.length - 1];
    const an = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
    const ah = (o) => [p2[0] + Math.cos(an + o) * -6, p2[1] + Math.sin(an + o) * -6];
    trail = `<path d="${d}" fill="none" stroke="${C.track}" stroke-width="1.6" stroke-dasharray="3 3"/>` +
      `<polygon points="${f(p2[0])},${f(p2[1])} ${f(ah(0.5)[0])},${f(ah(0.5)[1])} ${f(ah(-0.5)[0])},${f(ah(-0.5)[1])}" fill="${C.track}"/>`;
  }
  const static_ = tpl.track == null;
  // Sem role/aria-label aqui: o SvgXml transforma atributos em props camelCase ("aria-label" → "ariaLabel"),
  // que não existe no DOM. O rótulo acessível fica no View que envolve a figura (Figure.tsx).
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${base}` +
    (static_ ? '' : `<g opacity=".28">${a.svg}</g>`) + `<g>${b.svg}</g>` + trail + `</svg>`;
}

/** Um quadro da animação (0 = posição inicial, 1 = final), já com fundo, chão e aparelhos. */
function frame(ex, k) {
  const tpl = TPL[ex.tpl] || TPL.curl;
  const C = DEFAULT_COLORS;
  const base = `<rect x="0" y="0" width="200" height="200" fill="var(--fig-bg)"/>` + line([6, FLOOR + 2], [194, FLOOR + 2], 2, C.floor) + propsSVG(tpl.props, C);
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${base}${frameSVG(tpl, k, { prim: ex.pk || [], sec: ex.sk || [], gear: ex.gear }).svg}</svg>`;
}

export { render, frame, TPL };
