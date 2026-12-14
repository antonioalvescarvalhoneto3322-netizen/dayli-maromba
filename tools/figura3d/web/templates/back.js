// Costas e dorsais: remadas, puxadas, barra fixa, encolhimento.
import * as THREE from 'three';
import { V3, ease } from './common.js';
import { box, rod, beam, plateAt, M } from '../props.js';

const Y0 = 178.5;
const restAtSide = (k, s, hand, prep, info) => (s === 'L' ? info.sh3.clone().add(new V3(1.5, -45, -2.5)) : hand);

/** barra fixa ao longo de Z na altura das mãos, com colunas laterais */
function pullupStation({ info }) {
  const G = new THREE.Group();
  const g = info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5);
  const y = Math.max(info.hands.R.grip.y, info.hands.L.grip.y);
  G.add(rod(new V3(g.x, y, -48), new V3(g.x, y, 48), 1.3, M.chrome));
  for (const s of [1, -1]) {
    G.add(beam(new V3(g.x, 0, s * 50), new V3(g.x, y + 8, s * 50), 6, M.frame, 6));
    const f = box(30, 3.5, 7, M.frame, 1); f.position.set(g.x, 1.8, s * 50); G.add(f);
  }
  G.add(beam(new V3(g.x, y + 6, -50), new V3(g.x, y + 6, 50), 4, M.frame, 4, new V3(1, 0, 0)));
  return G;
}

/** puxada articulada (alavancas) — mesma da prova de conceito */
function pulldownLever({ info }) {
  const G = new THREE.Group();
  const P = info.pivot;
  const seatTop = Y0 - 136;
  const colBase = new V3(P.x + 9, 0, 0);
  G.add(beam(new V3(-26, 2.2, 0), new V3(colBase.x + 6, 2.2, 0), 5, M.frame, 9));
  for (const x of [-26, colBase.x + 4]) { const f = box(8, 4, 56, M.frame, 1.2); f.position.set(x, 2, 0); G.add(f); }
  G.add(beam(colBase.clone().setY(2), new V3(P.x + 3, P.y + 4, 0), 8, M.frame, 7));
  const headBox = box(10, 9, 16, M.frame, 2); headBox.position.set(P.x + 2, P.y + 1, 0); G.add(headBox);
  G.add(rod(new V3(P.x, P.y, -29), new V3(P.x, P.y, 29), 1.7, M.chrome));
  for (const s of ['R', 'L']) {
    const g = info.hands[s].grip, sz = Math.sign(g.z) || 1;
    const pz = new V3(P.x, P.y, sz * 27);
    const dir = g.clone().sub(pz); dir.z = 0;
    const L = dir.length(); dir.normalize();
    G.add(beam(pz, new V3(g.x, g.y, sz * 27).addScaledVector(dir, 2.5), 3.4, M.frame, 2.6));
    G.add(rod(new V3(g.x, g.y, sz * 27), new V3(g.x, g.y, g.z - sz * 5.5), 1.25, M.grip));
    const back = pz.clone().addScaledVector(dir, -Math.min(22, L * 0.42));
    G.add(beam(pz, back, 3.4, M.frame, 2.6));
    G.add(rod(back, back.clone().add(new V3(0, 0, sz * 13)), 1.4, M.chrome));
    G.add(plateAt(back.clone().add(new V3(0, 0, sz * 5.5)), new V3(0, 0, 1), 10.5, 2.6));
    G.add(plateAt(back.clone().add(new V3(0, 0, sz * 8.6)), new V3(0, 0, 1), 8.6, 2.3));
  }
  const seat = box(36, 6, 34, M.pad, 2.6); seat.position.set(-15, seatTop - 3, 0); G.add(seat);
  G.add(beam(new V3(-15, 2, 0), new V3(-15, seatTop - 6, 0), 5.5, M.frame));
  const kn = info.kneePad;
  G.add(rod(new V3(kn.x, kn.y, -15), new V3(kn.x, kn.y, 15), 3.5, M.pad, 28));
  const colAt = (y) => colBase.clone().lerp(new V3(P.x + 3, P.y + 4, 0), (y - 2) / (P.y + 2));
  G.add(beam(new V3(kn.x, kn.y, 0), colAt(kn.y), 3.6, M.frame, 3.6));
  return G;
}
const PULLDOWN_LEVER = {
  footZ: 14, kneeZ: 14.5, toeOut: 8, handZ: 23, elbowZ: 27, hand: 'grip', palm: 'pro', palmTwist: 35, cam: { yaw: -42, pitch: 10 },
  noGenericProps: true, props3d: pulldownLever, gear: 'none',
  prepare(rt, name, h) {
    const A = rt.pose(name, 0, h).hands.R.grip.clone(), B = rt.pose(name, 1, h).hands.R.grip.clone();
    const mid = A.clone().add(B).multiplyScalar(0.5), d = B.clone().sub(A);
    const perp = new V3(-d.y, d.x, 0).normalize();
    if (perp.x < 0) perp.negate();
    const P = mid.clone().addScaledVector(perp, 46); P.z = 0;
    const ang = (q) => Math.atan2(q.y - P.y, q.x - P.x);
    return { P, R: Math.hypot(A.x - P.x, A.y - P.y), a0: ang(A), a1: ang(B), knee: rt.pose(name, 0, h).feet.R.knee.clone() };
  },
  handPath(k, s, hand, prep) {
    let { a0, a1 } = prep;
    if (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; else if (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
    const a = a0 + (a1 - a0) * ease(k);
    return new V3(prep.P.x + prep.R * Math.cos(a), prep.P.y + prep.R * Math.sin(a), hand.z);
  },
  after(info, k, prep) { info.pivot = prep.P; info.kneePad = prep.knee.clone().add(new V3(-5.5, 8.6, 0)); },
};

/** remada na máquina com pilha: apoio de peito, cabo até a roldana e placas que sobem */
function rowStack({ info, k }) {
  const G = new THREE.Group();
  const c = info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5);
  const pul = new V3(72, Y0 - 84, 0);
  G.add(rod(info.hands.R.grip.clone().setZ(-9), info.hands.R.grip.clone().setZ(9), 1.1, M.grip));
  G.add(rod(c, pul, 0.38, M.cable, 8));
  const col = box(26, 150, 18, M.frame, 1.5); col.position.set(73, 75, 0); G.add(col);
  const w = mesh2(pul);
  G.add(w);
  for (let i = 0; i < 7; i++) {
    const p = box(20, 3, 14, i % 2 ? M.plate : M.plateRim, 0.6);
    p.position.set(73, 12 + i * 3.6 + (i >= 4 ? 10 * ease(k) : 0), 10);
    G.add(p);
  }
  return G;
}
function mesh2(p) { const o = rod(p.clone().setZ(-1.5), p.clone().setZ(1.5), 3.2, M.chrome); return o; }
/** remada articulada: alavanca presa embaixo, na frente, com anilha */
function rowLever({ info }) {
  const G = new THREE.Group();
  const P = new V3(52, 12, 0);
  for (const s of ['R', 'L']) {
    const g = info.hands[s].grip, sg = s === 'R' ? 1 : -1;
    const pz = P.clone().setZ(sg * 22);
    G.add(beam(pz, new V3(g.x, g.y, sg * 22), 3.4, M.frame, 2.6));
    G.add(rod(new V3(g.x, g.y, sg * 22), g.clone().setZ(g.z - sg * 4), 1.25, M.grip));
    const hm = pz.clone().lerp(new V3(g.x, g.y, sg * 22), 0.42);
    G.add(rod(hm, hm.clone().setZ(sg * 32), 1.4, M.chrome));
    G.add(plateAt(hm.clone().setZ(sg * 27), new V3(0, 0, 1), 10, 2.6));
  }
  G.add(rod(P.clone().setZ(-26), P.clone().setZ(26), 1.8, M.chrome));
  const b = box(30, 9, 56, M.frame, 1.5); b.position.set(54, 4.5, 0); G.add(b);
  return G;
}
/** barra da remada invertida: ao longo de Z, na altura das mãos */
function invertedBar({ info }) {
  const G = new THREE.Group();
  const g = info.hands.R.grip;
  G.add(rod(new V3(g.x, g.y, -45), new V3(g.x, g.y, 45), 1.3, M.chrome));
  for (const s of [1, -1]) {
    G.add(beam(new V3(g.x, 0, s * 47), new V3(g.x, g.y + 4, s * 47), 5, M.frame));
    const f = box(30, 3.5, 7, M.frame, 1); f.position.set(g.x, 1.8, s * 47); G.add(f);
  }
  return G;
}

export default {
  templates: {
    row_bent: { footZ: 12, kneeZ: 12.5, handZ: 18, elbowZ: 21, hand: 'grip', palm: 'pro', lookAhead: 0.3, cam: { yaw: -38, pitch: 12 }, gears: { db: { palm: 'in', handZ: 17 } } },
    row_tbar: { gear: 'none', footZ: 14, kneeZ: 15, toeOut: 10, handZ: 5, elbowZ: 16, hand: 'grip', palm: 'in', lookAhead: 0.3, cam: { yaw: -38, pitch: 12 } },
    row_tbar_db: {
      footZ: 14, kneeZ: 15, toeOut: 10, handZ: 3.5, elbowZ: 15, hand: 'grip', palm: 'in', lookAhead: 0.3, cam: { yaw: -38, pitch: 12 },
      oneDumbbell: (info) => info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5).add(new V3(0, -8, 0)), oneDumbbellAxis: () => new V3(0, 1, 0),
    },
    row_one: { footZ: 11, kneeZ: 12, handZ: (k, s) => (s === 'R' ? 17 : 14), elbowZ: 19, hand: { R: 'grip', L: 'flat' }, palm: 'in', oneHand: true, lookAhead: 0.2, cam: { yaw: -36, pitch: 13 } },
    row_seated: { footZ: 10, kneeZ: 11, handZ: 5, elbowZ: 18, hand: 'grip', palm: 'in', cam: { yaw: -36, pitch: 11 }, gears: { bd: { handZ: 10 } } },
    row_machine: { footZ: 14, kneeZ: 14, handZ: 17, elbowZ: 22, hand: 'grip', palm: 'in', props3d: rowLever, cam: { yaw: -36, pitch: 11 } },
    row_machine_chest: { footZ: 14, kneeZ: 14, handZ: 16, elbowZ: 22, hand: 'grip', palm: 'in', props3d: rowStack, noGenericPropsIdx: [], skipProps: [4], cam: { yaw: -36, pitch: 11 } },
    inverted_row: { footZ: 8, kneeZ: 9, handZ: 22, elbowZ: 26, hand: 'grip', palm: 'pro', noGenericProps: true, props3d: invertedBar, support: false, cam: { yaw: -30, pitch: 14 } },
    facepull: { footZ: 11, handZ: 9, elbowZ: 26, hand: 'grip', palm: 'in', cam: { yaw: -36, pitch: 8 } },
    shrug: { footZ: 11, handZ: 20, elbowZ: 20, hand: 'grip', palm: 'in', cam: { yaw: 32, pitch: 8 } },
    pulldown: { footZ: 14, kneeZ: 14.5, toeOut: 8, handZ: 30, elbowZ: 34, hand: 'grip', palm: 'pro', cam: { yaw: -40, pitch: 10 } },
    pulldown_kneel: { footZ: 9, kneeZ: 9, handZ: 22, elbowZ: 28, hand: 'grip', palm: 'pro', cam: { yaw: -38, pitch: 9 }, mat: { len: 90, width: 56, x: 0 } },
    pulldown_machine: PULLDOWN_LEVER,
    pullup: { hang: true, footZ: 6, kneeZ: 7, handZ: 26, elbowZ: 32, hand: 'grip', palm: 'pro', noGenericProps: true, props3d: pullupStation, support: false, cam: { yaw: -36, pitch: 4 } },
    dead_hang: { hang: true, footZ: 6, kneeZ: 7, handZ: 24, elbowZ: 30, hand: 'grip', palm: 'pro', noGenericProps: true, props3d: pullupStation, support: false, cam: { yaw: -36, pitch: 4 } },
    straight_pd: { footZ: 12, kneeZ: 12, handZ: 16, elbowZ: 18, hand: 'grip', palm: 'pro', cam: { yaw: -36, pitch: 8 } },
    row_cable_one: { footZ: 12, kneeZ: 12, handZ: (k, s) => (s === 'R' ? 15 : 19), elbowZ: 20, hand: { R: 'grip', L: 'relaxed' }, palm: 'in', oneHand: true, handPath: restAtSide, cam: { yaw: -38, pitch: 9 } },
  },
  byId: {
    'remada-curvada-halteres': { palm: 'in' },
    'puxada-frontal-fechada': { handZ: 5, elbowZ: 20, palm: 'in' },
    'puxada-supinada': { handZ: 16, elbowZ: 20, palm: 'sup' },
    'puxada-articulada-unilateral': Object.assign({ tplAs: 'pulldown_machine' }, PULLDOWN_LEVER),
    'barra-fixa-supinada': { palm: 'sup', handZ: 18, elbowZ: 22 },
    'remada-elastico': { handZ: 10 },
    'remada-unilateral-mochila': { gear: 'bp' },
    // as duas mãos juntas na alça da mochila, à frente das coxas (com as mãos afastadas a mochila ficava numa mão só)
    'encolhimento-mochila': {
      hand: 'grip', palm: 'back', handPath: (k, s, hand, prep, info) => info.sh3.clone().setZ(s === 'R' ? 4.5 : -4.5).add(new V3(13, -49, 0)),
    },
    '_custom-dorsais-db': { tplAs: 'row_bent', footZ: 12, kneeZ: 12.5, handZ: 17, elbowZ: 21, hand: 'grip', palm: 'in', lookAhead: 0.3, cam: { yaw: -38, pitch: 12 } },
    'pullover-polia': { handZ: 9, palm: 'in' },
  },
};
