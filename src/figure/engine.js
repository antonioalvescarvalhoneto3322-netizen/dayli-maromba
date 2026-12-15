// @ts-nocheck
/* Motor de ilustração 2D dos exercícios.
 * Um boneco articulado (cinemática direta + IK de 2 segmentos) desenhado em SVG.
 * Cada "template" descreve um padrão de movimento de um destes jeitos:
 *  - A e B: pose inicial e final (a animação vai e volta entre elas);
 *  - at(k): pose em cada instante de um ciclo contínuo, k de 0 a 1 (cardio, caminhada);
 *  - hold: true marca exercícios isométricos (entra na posição, segura e sai).
 * Ganchos opcionais desenham aparelhos que se mexem junto: back (atrás do corpo), mid (entre o lado
 * de lá e o lado de cá do corpo) e front (na frente). O exercício escolhe o template, o equipamento
 * e os músculos destacados.
 * Gera marcação SVG com cores em var(--fig-*); o app troca as variáveis pelas cores do tema
 * (ver Figure.tsx) e desenha com o react-native-svg.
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
    g.hu = vec(p.t + (p.hd || 0)); // eixo da cabeça (para o cabelo)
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
// Valor padrão dos ajustes de comprimento e de ombro/cabeça. Sem isso, quando só a pose B tinha, por exemplo,
// uaL: 0.55, a pose A herdava o braço encurtado de B (o crucifixo começava com os braços curtos).
const MIX_DEFAULT = { tL: 1, uaL: 1, faL: 1, thL: 1, shL: 1, uaL2: 1, faL2: 1, thL2: 1, shL2: 1, sup: 0, hd: 0 };
function mix(A, B, k) {
  const o = {};
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  for (const key of keys) {
    const a = A[key] ?? MIX_DEFAULT[key], b = B[key] ?? MIX_DEFAULT[key];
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
// larguras dos segmentos: [perto do tronco, na ponta] (membros afunilados, mais parecidos com o corpo)
const W = { hip: 19.5, chest: 22.5, fhip: 27, fchest: 31, ua: [11, 8.6], fa: [9, 7], th: [15.6, 12.2], sh: [12, 8.4], foot: 6.4 };
const OL = 2.6; // contorno
const f = (n) => Math.round(n * 10) / 10;
const line = (a, b, w, c, extra = '') =>
  `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const circ = (p, r, fill, extra = '') => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="${fill}" ${extra}/>`;
const at = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/** Segmento com pontas arredondadas e largura variando de w1 (em a) para w2 (em b). */
function capsule(a, b, w1, w2, fill) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const r1 = w1 / 2, r2 = w2 / 2;
  if (len < 0.01) return circ(a, Math.max(r1, r2), fill);
  const nx = -dy / len, ny = dx / len;
  const a1 = [a[0] + nx * r1, a[1] + ny * r1], a2 = [a[0] - nx * r1, a[1] - ny * r1];
  const b1 = [b[0] + nx * r2, b[1] + ny * r2], b2 = [b[0] - nx * r2, b[1] - ny * r2];
  return `<path d="M${f(a1[0])} ${f(a1[1])}L${f(b1[0])} ${f(b1[1])}A${f(r2)} ${f(r2)} 0 0 0 ${f(b2[0])} ${f(b2[1])}` +
    `L${f(a2[0])} ${f(a2[1])}A${f(r1)} ${f(r1)} 0 0 0 ${f(a1[0])} ${f(a1[1])}Z" fill="${fill}"/>`;
}
/** Cabelo curto: arco por cima e por trás da cabeça (de frente: só por cima). */
function hairSVG(g, C) {
  const hu = g.hu, hn = [-hu[1], hu[0]];
  const R = L.HEAD - 1.2;
  const p = (deg) => {
    const a = rad(deg);
    return add(g.head, [R * (Math.cos(a) * hu[0] - Math.sin(a) * hn[0]), R * (Math.cos(a) * hu[1] - Math.sin(a) * hn[1])]);
  };
  const [a, b] = g.front ? [-62, 62] : [-40, 118];
  const p1 = p(a), p2 = p(b);
  return `<path d="M${f(p1[0])} ${f(p1[1])}A${R} ${R} 0 0 0 ${f(p2[0])} ${f(p2[1])}" stroke="${C.hair}" stroke-width="4.4" stroke-linecap="round" fill="none"/>`;
}

/** Sombra no chão, sob as partes do corpo que estão perto do piso. */
function shadowSVG(g, C) {
  const pts = [g.leg1.ankle, g.leg1.toe, g.leg2.ankle, g.leg2.toe, g.leg1.knee, g.leg2.knee, g.hip, g.sh, g.head, g.arm1.hand, g.arm2.hand, g.arm1.elbow];
  const near = pts.filter((q) => q[1] > FLOOR - 15 && q[1] < FLOOR + 8);
  if (!near.length) return '';
  const xs = near.map((q) => q[0]);
  const mn = Math.min(...xs), mx = Math.max(...xs);
  return `<ellipse cx="${f((mn + mx) / 2)}" cy="${FLOOR + 1}" rx="${f(Math.max(13, (mx - mn) / 2 + 9))}" ry="3.4" fill="${C.shadow}"/>`;
}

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
    s += capsule(lg.base, lg.knee, W.th[0] + OL, W.th[1] + OL, C.outline) + capsule(lg.knee, lg.ankle, W.sh[0] + OL, W.sh[1] + OL, C.outline) +
      line(lg.ankle, lg.toe, W.foot + OL, C.outline);
    s += capsule(lg.knee, lg.ankle, W.sh[0], W.sh[1], skin) + line(lg.ankle, lg.toe, W.foot, C.shoe);
    s += capsule(lg.base, lg.knee, W.th[0], W.th[1], skin);
    s += capsule(lg.base, at(lg.base, lg.knee, 0.42), W.th[0] + 0.5, lerp(W.th[0], W.th[1], 0.42) + 0.5, C.shorts);
    s += limbMuscles(which, ['th', 'sh']);
    return s;
  };
  const drawArm = (arm, skin, which) => {
    let s = '';
    s += capsule(arm.base, arm.elbow, W.ua[0] + OL, W.ua[1] + OL, C.outline) + capsule(arm.elbow, arm.hand, W.fa[0] + OL, W.fa[1] + OL, C.outline);
    s += capsule(arm.base, arm.elbow, W.ua[0], W.ua[1], skin) + capsule(arm.elbow, arm.hand, W.fa[0], W.fa[1], skin);
    s += capsule(arm.base, at(arm.base, arm.elbow, 0.32), W.ua[0] + 0.5, lerp(W.ua[0], W.ua[1], 0.32) + 0.5, C.shirt);
    s += limbMuscles(which, ['ua', 'fa']);
    if (arm.hasGrip) s += line(arm.hand, arm.grip, 7.4, C.outline) + line(arm.hand, arm.grip, 5, skin);
    s += circ(arm.grip, 4.2, skin, `stroke="${C.outline}" stroke-width="1.2"`);
    return s;
  };
  const torso = () => {
    let s = '';
    const w1 = g.front ? W.fhip : W.hip, w2 = g.front ? W.fchest : W.chest;
    s += line(g.neck, g.head, 7.4, C.outline) + line(g.neck, g.head, 4.8, C.skin);
    s += capsule(g.hip, g.sh, w1 + OL, w2 + OL, C.outline);
    s += capsule(g.hip, g.sh, w1, w2, C.shirt);
    // shorts na pelve
    s += capsule(g.hip, at(g.hip, g.sh, 0.12), w1 + 0.4, lerp(w1, w2, 0.12) + 0.4, C.shorts);
    let m = '';
    for (const k of sec) if ((g.front && FRONT_SHAPES[k] ? FRONT_SHAPES : MUSCLE_SHAPES)[k]?.[0] === 'torso' || (g.front && k === 'abductors')) m += muscleSVG(g, k, C.sec, 1);
    for (const k of prim) if ((g.front && FRONT_SHAPES[k] ? FRONT_SHAPES : MUSCLE_SHAPES)[k]?.[0] === 'torso' || (g.front && k === 'abductors')) m += muscleSVG(g, k, C.prim, 1);
    s += m;
    s += circ(g.head, L.HEAD, C.skin, `stroke="${C.outline}" stroke-width="1.4"`);
    s += hairSVG(g, C);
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
function gearSVG(g, gear, attach, C, tpl, k = 1) {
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
    else if (gear === 'db' && tpl.vdb) {
      // halter em pé, seguro pela cabeça de cima com as duas mãos (remada cavalinho com halter)
      s += `<rect x="${f(p[0] - 2.6)}" y="${f(p[1] - 3)}" width="5.2" height="20" rx="2" fill="${C.metal}"/>` +
        `<rect x="${f(p[0] - 8)}" y="${f(p[1] - 6)}" width="16" height="6" rx="2" fill="${C.plate}" stroke="${C.metal}" stroke-width="1"/>` +
        `<rect x="${f(p[0] - 8)}" y="${f(p[1] + 14)}" width="16" height="6" rx="2" fill="${C.plate}" stroke="${C.metal}" stroke-width="1"/>`;
      break;
    } else if (gear === 'db') s += `<rect x="${f(p[0] - 8)}" y="${f(p[1] - 4.5)}" width="16" height="9" rx="3" fill="${C.metal}"/>` + `<rect x="${f(p[0] - 9.5)}" y="${f(p[1] - 6)}" width="5" height="12" rx="2" fill="${C.plate}" stroke="${C.metal}" stroke-width="1"/><rect x="${f(p[0] + 4.5)}" y="${f(p[1] - 6)}" width="5" height="12" rx="2" fill="${C.plate}" stroke="${C.metal}" stroke-width="1"/>`;
    else if (gear === 'bt') s += `<rect x="${f(p[0] - 3.5)}" y="${f(p[1] - 9)}" width="7" height="16" rx="2.5" fill="${C.band2}" opacity=".85"/>`;
    else if (gear === 'pl') s += circ([p[0], p[1] + 6], 11, C.plate, `stroke="${C.metal}" stroke-width="2"`) + circ([p[0], p[1] + 6], 3, C.metal);
    else if (gear === 'gr') {
      // hand grip: as hastes fecham conforme a mão aperta
      const open = lerp(7, 1.2, k);
      s += `<path d="M${f(p[0] - 1 - open)} ${f(p[1] + 9)} L${f(p[0])} ${f(p[1] - 8)} L${f(p[0] + 1 + open)} ${f(p[1] + 9)}" stroke="${C.metal}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
        circ([p[0], p[1] - 9], 2.6, 'none', `stroke="${C.metal}" stroke-width="1.6"`);
    }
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
  // as duas poses usam alvo para a mão (antes a final usava ângulos e a interpolação mantinha o alvo da inicial: o braço não subia)
  preacher: {
    A: SE({ t: 172, x: 86, handAt: [148, 128], eb: -1 }), B: SE({ t: 172, x: 86, handAt: [118, 72], eb: -1 }), track: 'hand',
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
  // isométrico: desce encostado na parede e segura
  wallsit: {
    A: S({ x: 61, y: 100, t: 180, ua: 6, fa: 8, footAt: [80, 174], footAt2: [76, 174] }),
    B: S({ x: 62, y: 130, t: 180, ua: 90, fa: 90, footAt: [104, 174], footAt2: [100, 174] }),
    track: null, hold: true, props: [{ r: [40, 20, 9, 157] }],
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
  shrug: { A: S({ ua: 2, fa: 2, sup: 0 }), B: S({ ua: 2, fa: 2, sup: 9 }), track: null },
  pulldown: {
    A: SE({ x: 88, handAt: [94, 18], eb: -1, footAt: [124, 174] }), B: SE({ x: 88, t: 172, handAt: [100, 70], eb: -1, footAt: [124, 174] }),
    track: 'hand', pull: [94, 6], props: [...seat, { r: [104, 118, 18, 7], rx: 3 }, column(60)], lpbar: true,
  },
  pulldown_kneel: {
    A: { anchor: 'knee', ax: 104, ay: 170, t: 180, th: 0, sh: -90, ft: -90, handAt: [102, 30], eb: -1 },
    B: { anchor: 'knee', ax: 104, ay: 170, t: 172, th: 0, sh: -90, ft: -90, handAt: [110, 92], eb: -1 },
    track: 'hand', pull: [104, 8], props: [{ r: [60, 4, 90, 6] }],
  },
  // barra alta e joelhos dobrados para trás: pendurado, o corpo não atravessa o chão (o piso fica fora do quadro)
  pullup: {
    A: { x: 98, y: 120, t: 180, handAt: [100, 12], eb: -1, th: 12, sh: -96, ft: 0 },
    B: { x: 96, y: 84, t: 172, handAt: [100, 12], eb: -1, th: 16, sh: -96, ft: 0 },
    track: 'head', noFloor: true, props: [{ l: [40, 12, 160, 12], w: 4, c: 'metal' }, { r: [40, 12, 5, 188] }, { r: [155, 12, 5, 188] }],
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
TPL.calf_iso = Object.assign({}, TPL.calf_stand, { track: null, hold: true });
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
// caminhada no lugar, com os halteres pendurados ao lado do corpo
TPL.farmer = {
  at: (k) => {
    const p1 = stridePos(k, 117, 83, 174, 9), p2 = stridePos(k + 0.5, 117, 83, 174, 9);
    const sw = Math.cos(TAU * k);
    return {
      x: 100, y: 100 - 1.2 * Math.cos(TAU * 2 * (k - 0.3)), t: 180, footAt: [p1.x, p1.y], footAt2: [p2.x, p2.y], kb: 1, kb2: 1,
      ft: p1.ft, ft2: p2.ft, ua: -4 * sw, fa: -4 * sw, ua2: 4 * sw, fa2: 4 * sw,
    };
  },
  period: 1300, track: null,
};
// isométrico: pega as anilhas no chão, fica em pé e segura
TPL.plate_pinch = {
  A: { x: 80, y: 132, t: 125, ua: 0, fa: 0, footAt: [106, 174], footAt2: [100, 174], kb: 1, kb2: 1, ft: 90 },
  B: S({ ua: 2, fa: 2 }), track: null, hold: true,
};
// isométrico: pendurado, encaixa os ombros (suspensão ativa) e segura
TPL.dead_hang = {
  A: { x: 98, y: 124, t: 180, handAt: [100, 12], eb: -1, th: 10, sh: -94, ft: 0 },
  B: { x: 98, y: 118, t: 178, handAt: [100, 12], eb: -1, th: 14, sh: -96, ft: 0 },
  track: null, hold: true, noFloor: true, props: TPL.pullup.props,
};
TPL.gripper = { A: S({ ua: 8, fa: 100, hw: 0 }), B: S({ ua: 8, fa: 104, hw: 10 }), track: null };
// abdômen (usado nos exercícios criados pela pessoa)
TPL.crunch = {
  A: { x: 110, y: 166, t: 270, ua: 100, fa: 100, footAt: [146, 174], kb: 1, ft: 90 },
  B: { x: 110, y: 166, t: 236, ua: 70, fa: 74, footAt: [146, 174], kb: 1, ft: 90 }, track: 'head',
};
// abdômen (catálogo)
// isométrico: deitado apoiado nos antebraços, sobe o corpo alinhado e segura (cotovelos sob os ombros)
TPL.plank = {
  A: { x: 94, y: 166, t: 117, th: 268, sh: 268, ft: 10, ua: 0, fa: 90 },
  B: { x: 96, y: 151, t: 100, th: 280, sh: 280, ft: 10, ua: 0, fa: 90 },
  track: null, hold: true,
};
TPL.leg_raise = {
  A: { x: 104, y: 166, t: 270, ua: 90, fa: 90, th: 92, sh: 92, ft: 178 },
  B: { x: 104, y: 166, t: 270, ua: 90, fa: 90, th: 178, sh: 178, ft: 92 },
  track: 'ankle',
};
TPL.hanging_raise = {
  A: { x: 98, y: 120, t: 180, handAt: [100, 12], eb: -1, th: 8, sh: 4, ft: 84 },
  B: { x: 98, y: 120, t: 176, handAt: [100, 12], eb: -1, th: 92, sh: 92, ft: 170 },
  track: 'ankle', noFloor: true, props: TPL.pullup.props,
};
TPL.bicycle = {
  A: { x: 112, y: 166, t: 242, handT: [8, -2], eb: 1, th: 205, sh: 80, ft: 170, th2: 100, sh2: 100, ft2: 190 },
  B: { x: 112, y: 166, t: 242, handT: [8, -2], eb: 1, th: 100, sh: 100, ft: 190, th2: 205, sh2: 80, ft2: 170 },
  track: 'knee',
};
// as pernas alternam sem parar; a coxa passa por baixo do corpo (288° → 436°, isto é, 76° depois de uma volta)
TPL.mountain = {
  at: (k) => {
    const leg = (ph) => {
      const s = (1 - Math.cos(TAU * ph)) / 2;
      return { th: lerp(288, 436, s), sh: lerp(288, 282, s), ft: lerp(22, 10, s) };
    };
    const l1 = leg(k), l2 = leg(k + 0.5);
    // o quadril sobe um pouco quando uma coxa passa na vertical, para o joelho não raspar o chão
    return { x: 96.8, y: 141.7 - 7 * Math.abs(Math.sin(TAU * k)), t: 108, th: l1.th, sh: l1.sh, ft: l1.ft, th2: l2.th, sh2: l2.sh, ft2: l2.ft, handAt: [138, 174], eb: -1 };
  },
  period: 950, track: null,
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
// isométrico: sobe até 90° e segura
TPL.curl_iso = { A: S({ ua: 4, fa: 12 }), B: S({ ua: 6, fa: 90 }), track: null, hold: true, pull: [104, 174] };

// ---------- movimentos em ciclo ----------
const TAU = Math.PI * 2;
const frac = (x) => x - Math.floor(x);
const smooth01 = (x) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, x)))) / 2;

/** Tornozelo numa passada no lugar. No apoio, o pé vai para trás junto com o chão (ou a lona da esteira);
 * no fim do apoio o calcanhar sobe; no balanço, o pé volta pelo ar. */
function stridePos(ph, xf, xb, y, lift, stance = 0.6) {
  ph = frac(ph);
  if (ph < stance) {
    const s = ph / stance;
    const push = s > 0.78 ? (s - 0.78) / 0.22 : 0;
    return { x: lerp(xf, xb, s), y: y - 4 * push, ft: s < 0.12 ? lerp(80, 90, s / 0.12) : 90 + 26 * push };
  }
  const s = (ph - stance) / (1 - stance);
  return { x: lerp(xb, xf, smooth01(s)), y: y - 4 * (1 - s) - lift * Math.sin(Math.PI * s), ft: lerp(116, 80, smooth01(s)) };
}
const rect = (x, y, w, h, fill, rx = 2, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;

// ---------- costas ----------
// puxada alta na máquina articulada: pegadores na ponta de uma alavanca; as anilhas sobem do outro lado do eixo
TPL.pulldown_machine = {
  A: SE({ x: 88, t: 180, handAt: [102, 24], eb: -1, footAt: [124, 174] }),
  B: SE({ x: 88, t: 186, handAt: [106, 78], eb: -1, footAt: [124, 174] }),
  track: 'hand', pad: 'knee',
  props: [...seat, { r: [50, 22, 8, 155], op: 0.55 }, { l: [54, 26, 70, 30], w: 6 }],
  back: (g, k, C) => {
    const P = [68, 30], H = g.arm1.hand;
    const horn = [P[0] - (H[0] - P[0]) * 0.22, P[1] - (H[1] - P[1]) * 0.22];
    return line(horn, H, 4.5, C.metal) + circ(horn, 9.5, C.plate, `stroke="${C.metal}" stroke-width="2"`) + circ(horn, 2.6, C.metal) + circ(P, 3.6, C.metal);
  },
};
// apoio de peito das remadas sentadas
const chestPad = [{ r: [104, 74, 9, 40], rx: 4, fill: 'pad' }, { r: [107, 112, 4, 26] }];
// remada na máquina com pilha de placas: o cabo passa pela roldana e as placas sobem ao puxar
TPL.row_machine_chest = {
  A: SE({ t: 174, handT: [-2, 54], eb: -1 }),
  B: SE({ t: 179, handT: [-26, 12], eb: -1 }),
  track: 'hand',
  props: [...seat, ...chestPad, { r: [160, 30, 26, 147], op: 0.45 }],
  back: (g, k, C) => {
    const H = g.arm1.hand, pul = [172, 84], lift = 16 * k;
    let s = line(H, pul, 1.7, C.metal) + line([176, 86], [176, 134 - lift], 1.7, C.metal);
    for (let i = 0; i < 6; i++) s += rect(165, 136 + i * 7 - (i < 3 ? lift : 0), 22, 5.5, C.plate, 1.5, `stroke="${C.metal}" stroke-width="1"`);
    return s + circ(pul, 4.5, C.equip, `stroke="${C.metal}" stroke-width="1.6"`);
  },
};
// remada articulada: alavanca presa embaixo, na frente, com anilha no meio
TPL.row_machine = {
  A: SE({ t: 174, handT: [-2, 54], eb: -1 }),
  B: SE({ t: 179, handT: [-26, 12], eb: -1 }),
  track: 'hand',
  props: [...seat, ...chestPad, { r: [138, 168, 30, 9], rx: 3 }],
  back: (g, k, C) => {
    const P = [152, 166], H = g.arm1.hand, horn = at(P, H, 0.42);
    return line(P, H, 4.5, C.metal) + circ(horn, 11, C.plate, `stroke="${C.metal}" stroke-width="2"`) + circ(horn, 3, C.metal) + circ(P, 4, C.metal);
  },
};
// cavalinho com halter: mesma postura do cavalinho com barra, com um halter em pé seguro com as duas mãos
TPL.row_tbar_db = { A: TPL.row_tbar.A, B: TPL.row_tbar.B, track: 'hand', vdb: true };

// ---------- peito ----------
// voador (crucifixo na máquina), visto de frente: os braços quase estendidos fecham à frente do peito.
// Na vista de frente, o braço que vem para a frente "encurta"; comprimento negativo = passou para o outro lado.
TPL.fly_machine = {
  A: { view: 'front', x: 100, y: 126, t: 180, ua: 94, fa: 100, th: 10, sh: 0, thL: 0.55 },
  B: { view: 'front', x: 100, y: 126, t: 180, ua: 92, fa: 96, uaL: -0.14, faL: -0.24, th: 10, sh: 0, thL: 0.55 },
  track: 'hand',
  props: [{ r: [84, 52, 32, 78], rx: 6, op: 0.6 }, { r: [78, 130, 44, 7] }, { r: [96, 137, 8, 40] }],
  back: (g, k, C) => [[g.arm1, 114], [g.arm2, 86]].map(([a, px]) =>
    line([px, 48], add(a.grip, [0, -9]), 4, C.metal) + circ([px, 48], 3.4, C.metal) + line(add(a.grip, [0, -9]), add(a.grip, [0, 9]), 4.6, C.metal)).join(''),
};

// ---------- abdômen ----------
// banco inclinado: cabeça na parte alta, pernas para baixo; as pernas sobem até passar da perpendicular
TPL.leg_raise_incline = {
  A: { x: 111.4, y: 112.6, t: 247.4, handAt: [40, 90], eb: 1, th: 67.4, sh: 67.4, ft: 157.4 },
  B: { x: 111.4, y: 112.6, t: 247.4, handAt: [40, 90], eb: 1, th: 166, sh: 166, ft: 256 },
  track: 'ankle', props: [{ l: [36, 96, 162, 149], w: 8 }, { r: [46, 101, 6, 76] }, { r: [149, 150, 6, 27] }, { c: [36, 90, 4.6] }],
};
// o contrário: banco declinado, cabeça na parte baixa e pés presos no alto; quem sobe é o tronco
TPL.situp_decline = {
  A: { x: 114.6, y: 102.8, t: 292.9, handT: [-14, 12], eb: 1, footAt: [158, 128], kb: 1, ft: 66 },
  B: { x: 114.6, y: 102.8, t: 206, handT: [-14, 12], eb: 1, footAt: [158, 128], kb: 1, ft: 66 },
  track: 'head',
  props: [{ l: [34, 152, 136, 109], w: 8 }, { r: [38, 156, 6, 21] }, { r: [127, 113, 7, 64] }, { l: [131, 124, 162, 138], w: 5 }],
  front: (g, k, C) => circ([164, 123], 6, C.pad, `stroke="${C.metal}" stroke-width="1.2"`),
};

// ---------- cardio ----------
// esteira: caminhada no lugar; a lona (com as marcas) corre para trás na mesma velocidade do pé apoiado
const BELT = 165, TM_F = 120, TM_B = 76;
const TM_GAP = (TM_F - TM_B) / 0.6 / 5; // a lona anda 5 marcas por ciclo: a animação emenda sem pulo
TPL.treadmill = {
  at: (k) => {
    const p1 = stridePos(k, TM_F, TM_B, BELT - 3, 12), p2 = stridePos(k + 0.5, TM_F, TM_B, BELT - 3, 12);
    const sw = Math.cos(TAU * k);
    return {
      x: 98, y: 91.5 - 1.4 * Math.cos(TAU * 2 * (k - 0.3)), t: 175,
      footAt: [p1.x, p1.y], footAt2: [p2.x, p2.y], kb: 1, kb2: 1, ft: p1.ft, ft2: p2.ft,
      ua: -30 * sw, fa: -30 * sw + 80, ua2: 30 * sw, fa2: 30 * sw + 80,
    };
  },
  period: 1150, track: 'ankle', shadow: false,
  props: [
    { r: [26, 171, 140, 6], rx: 3 }, { r: [146, 156, 24, 17], rx: 5 },
    { l: [160, 160, 152, 78], w: 6 }, { r: [136, 66, 32, 15], rx: 4 }, { r: [140, 69, 24, 8], rx: 2, fill: 'screen' },
    { l: [154, 98, 128, 101], w: 4, c: 'metal' },
  ],
  back: (g, k, C) => {
    let s = rect(28, BELT, 128, 7, C.belt, 3.5);
    const off = frac(5 * k) * TM_GAP;
    for (let i = 0; i < 10; i++) {
      const x = 36 + i * TM_GAP - off;
      if (x > 32 && x < 150) s += line([x, BELT + 2.2], [x + 6, BELT + 2.2], 1.4, C.metal, 'opacity=".55"');
    }
    return s;
  },
};
// bike: pedalada contínua; o pé acompanha o pedal, um pouco atrás dele (o pedal fica sob a planta do pé)
const BK = { cx: 113, cy: 150, r: 13 };
const pedalAt = (a) => [BK.cx + BK.r * Math.cos(a), BK.cy + BK.r * Math.sin(a)];
const pedalSVG = (p, C) => rect(p[0] - 6, p[1] - 1.8, 12, 3.6, C.metal, 1.5);
TPL.bike = {
  at: (k) => {
    const a1 = TAU * k, a2 = a1 + Math.PI;
    const p1 = pedalAt(a1), p2 = pedalAt(a2);
    return {
      x: 87, y: 96, t: 154,
      footAt: [p1[0] - 6, p1[1] - 3.5], footAt2: [p2[0] - 6, p2[1] - 3.5], kb: 1, kb2: 1,
      ft: 96 + 12 * Math.sin(a1), ft2: 96 + 12 * Math.sin(a2),
      handAt: [139, 87], handAt2: [137, 88], eb: -1, eb2: -1,
    };
  },
  period: 1000, track: 'ankle', shadow: false,
  props: [
    { l: [62, 174, 164, 174], w: 5 }, { l: [104, 150, 80, 174], w: 5 }, { l: [146, 150, 152, 174], w: 5 },
    { r: [75, 102, 24, 6], rx: 3, fill: 'pad' }, { r: [138, 76, 16, 10], rx: 2, fill: 'screen' },
  ],
  back: (g, k, C) => {
    const p2 = pedalAt(TAU * k + Math.PI), a = TAU * k * 2;
    return line([BK.cx, BK.cy], p2, 4, C.metal, 'opacity=".7"') + pedalSVG(p2, C) +
      circ([146, 150], 17, C.equip, `stroke="${C.metal}" stroke-width="2"`) +
      line([146, 150], [146 + 13 * Math.cos(a), 150 + 13 * Math.sin(a)], 2.4, C.metal) + circ([146, 150], 3.4, C.metal);
  },
  mid: (g, k, C) => {
    const p1 = pedalAt(TAU * k);
    return line([89, 107], [BK.cx, BK.cy], 5, C.equip) + line([BK.cx, BK.cy], [138, 114], 6, C.equip) + line([138, 116], [140, 87], 4.5, C.metal) +
      line([134, 87], [147, 85], 4, C.metal) + line([BK.cx, BK.cy], p1, 4.5, C.metal) + circ([BK.cx, BK.cy], 5, C.metal) + pedalSVG(p1, C);
  },
};
// escada (simulador de escada): os degraus descem sem parar e os pés sobem alternando, um degrau sim, outro não
const STP = { x: 96, y: 158, d: 17, h: 13 };
function stairFoot(ph) {
  ph = frac(ph);
  if (ph < 0.5) { const lv = 1 - 2 * ph; return { x: STP.x + lv * STP.d, y: STP.y - lv * STP.h, ft: 90 }; }
  const s = 2 * ph - 1, lv = smooth01(s);
  return { x: STP.x + lv * STP.d + 5 * Math.sin(Math.PI * s), y: STP.y - lv * STP.h - 11 * Math.sin(Math.PI * s), ft: lerp(110, 88, s) };
}
TPL.stairs = {
  at: (k) => {
    const f1 = stairFoot(k), f2 = stairFoot(k + 0.5);
    return {
      x: 86, y: 86 + 1.4 * Math.cos(TAU * 2 * k), t: 171,
      footAt: [f1.x, f1.y], footAt2: [f2.x, f2.y], kb: 1, kb2: 1, ft: f1.ft, ft2: f2.ft,
      handAt: [112, 86], handAt2: [110, 87], eb: -1, eb2: -1,
    };
  },
  period: 1300, track: 'ankle', shadow: false,
  props: [
    { l: [92, 178, 166, 122], w: 18 }, { r: [68, 171, 104, 6], rx: 3 },
    { l: [162, 174, 158, 64], w: 7 }, { r: [144, 52, 30, 14], rx: 4 }, { r: [148, 55, 22, 8], rx: 2, fill: 'screen' },
    { l: [158, 88, 106, 88], w: 4, c: 'metal' },
  ],
  back: (g, k, C) => {
    let s = '';
    const u = frac(2 * k);
    for (let n = -1; n <= 4; n++) {
      const lv = n - u;
      if (lv < -0.95 || lv > 3.3) continue;
      s += rect(STP.x + 6 + lv * STP.d - STP.d / 2 - 0.5, STP.y + 3 - lv * STP.h, STP.d + 1, 5, C.belt, 1.5);
    }
    return s;
  },
};
// cardio criado pela pessoa: corrida no lugar, elevando os joelhos
TPL.jog = {
  at: (k) => {
    // fase deslocada de 1/8 de volta: nenhum dos quadros 0, 1/4, 1/2 e 3/4 fica com os dois pés no chão, e a capa
    // (coverK) pega o joelho direito no ponto mais alto
    const p = k + 0.875;
    const up = (ph) => Math.max(0, Math.sin(TAU * ph));
    const l1 = up(p), l2 = up(p + 0.5), sw = Math.sin(TAU * p);
    return {
      x: 100, y: 99 - 2.5 * Math.max(l1, l2), t: 178,
      th: 2 + 70 * l1, sh: 2 - 32 * l1, ft: 90 + 14 * l1, th2: 2 + 70 * l2, sh2: 2 - 32 * l2, ft2: 90 + 14 * l2,
      ua: 32 * sw, fa: 32 * sw + 82, ua2: -32 * sw, fa2: -32 * sw + 82,
    };
  },
  period: 800, track: 'knee', coverK: 0.375,
};

// ---------- renderização ----------
/** Suavização (aceleração e frenagem suaves nas pontas do movimento). */
const ease = (k) => k * k * k * (k * (k * 6 - 15) + 10);
const clamp01 = (k) => Math.max(0, Math.min(1, k));
function poseAt(tpl, k) {
  if (tpl.at) return solve(tpl.at(frac(k)));
  return solve(mix(tpl.A, tpl.B, ease(clamp01(k))));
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
  hair: 'var(--fig-hair)', shadow: 'var(--fig-shadow)', screen: 'var(--fig-screen)', belt: 'var(--fig-belt)',
};
const tplOf = (ex) => TPL[ex.tpl] || TPL.curl;

function frameSVG(tpl, k, opt) {
  const C = DEFAULT_COLORS;
  const g = poseAt(tpl, k);
  // posição do aparelho no mesmo tempo do corpo (com a mesma suavização)
  const kk = tpl.at ? frac(k) : ease(clamp01(k));
  const attach = tpl.attach && ['bb', 'sm', 'bp', 'ez'].includes(opt.gear) ? tpl.attach : opt.gear === 'bp' && tpl.attach ? tpl.attach : 'hands';
  const gear = opt.gear === 'mc' || opt.gear === 'bw' || opt.gear === 'cd' ? '' : opt.gear;
  const gearS = gearSVG(g, gear, attach === 'hip' && !['bb', 'bp'].includes(opt.gear) ? 'none' : attach, C, tpl, kk);
  const hook = (fn) => (fn ? fn(g, kk, C) : '');
  const body = drawBody(g, { colors: C, prim: opt.prim, sec: opt.sec, tAngle: 0, mid: hook(tpl.mid) });
  const shadow = tpl.shadow === false || tpl.noFloor ? '' : shadowSVG(g, C);
  return { g, svg: shadow + hook(tpl.back) + body + extras(g, tpl, C) + gearS + hook(tpl.front) };
}

const baseSVG = (tpl, C) =>
  `<rect x="0" y="0" width="200" height="200" fill="var(--fig-bg)"/>` + (tpl.noFloor ? '' : line([6, FLOOR + 2], [194, FLOOR + 2], 2, C.floor)) + propsSVG(tpl.props, C);

/** Capa: posição inicial em transparência, posição final e a trajetória do movimento.
 * Nos movimentos em ciclo, a trajetória é a volta completa. */
function render(ex) {
  const tpl = tplOf(ex);
  const C = DEFAULT_COLORS;
  const o = { prim: ex.pk || [], sec: ex.sk || [], gear: ex.gear };
  const kA = 0, kB = tpl.at ? tpl.coverK ?? 0.5 : 1;
  const a = frameSVG(tpl, kA, o);
  const b = frameSVG(tpl, kB, o);
  let trail = '';
  if (tpl.track) {
    const n = tpl.at ? 32 : 12;
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(trackPoint(poseAt(tpl, tpl.at ? kB + i / n : i / n), tpl.track));
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('');
    const p1 = pts[pts.length - 2], p2 = pts[pts.length - 1];
    const an = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
    const ah = (q) => [p2[0] + Math.cos(an + q) * -6, p2[1] + Math.sin(an + q) * -6];
    trail = `<path d="${d}" fill="none" stroke="${C.track}" stroke-width="1.6" stroke-dasharray="3 3"/>` +
      `<polygon points="${f(p2[0])},${f(p2[1])} ${f(ah(0.5)[0])},${f(ah(0.5)[1])} ${f(ah(-0.5)[0])},${f(ah(-0.5)[1])}" fill="${C.track}"/>`;
  }
  const static_ = tpl.track == null || tpl.at;
  // Sem role/aria-label aqui: o SVG vira componentes com props camelCase ("aria-label" → "ariaLabel"),
  // que não existem no DOM. O rótulo acessível fica no View que envolve a figura (Figure.tsx).
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${baseSVG(tpl, C)}` +
    (static_ ? '' : `<g opacity=".28">${a.svg}</g>`) + `<g>${b.svg}</g>` + trail + `</svg>`;
}

/** Cronômetro no canto dos exercícios isométricos: o arco enche durante a sustentação. */
function holdRing(p, C) {
  const cx = 179, cy = 23, r = 11;
  p = clamp01(p);
  let s = circ([cx, cy], r, 'none', `stroke="${C.floor}" stroke-width="3.4"`) + line([cx, cy - r - 5.5], [cx, cy - r - 2.5], 3.4, C.floor);
  if (p > 0.995) s += circ([cx, cy], r, 'none', `stroke="${C.track}" stroke-width="3.4"`);
  else if (p > 0.005) {
    const a = -Math.PI / 2 + p * TAU;
    s += `<path d="M${cx} ${cy - r}A${r} ${r} 0 ${p > 0.5 ? 1 : 0} 1 ${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}" stroke="${C.track}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
  }
  return s;
}

/** Um quadro da animação, já com fundo, chão e aparelhos.
 * k: 0 = posição inicial e 1 = final; nos movimentos em ciclo, k é o momento do ciclo (0 a 1).
 * opts.hold (0 a 1): desenha o cronômetro de sustentação dos isométricos. */
function frame(ex, k, opts = {}) {
  const tpl = tplOf(ex);
  const C = DEFAULT_COLORS;
  const ring = opts.hold == null ? '' : holdRing(opts.hold, C);
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${baseSVG(tpl, C)}${frameSVG(tpl, k, { prim: ex.pk || [], sec: ex.sk || [], gear: ex.gear }).svg}${ring}</svg>`;
}

/** Como animar: ciclo contínuo (cardio, caminhada), isométrico (segura) ou vai e volta; duração de uma volta em ms. */
function meta(ex) {
  const tpl = tplOf(ex);
  const cycle = !!tpl.at;
  return { cycle, hold: !!tpl.hold, period: tpl.period || (cycle ? 1200 : tpl.hold ? 4600 : 3400) };
}

export { render, frame, meta, TPL };
