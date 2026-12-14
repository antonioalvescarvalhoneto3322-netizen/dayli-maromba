// Vistas frontais do app. Onde o 2D não guarda profundidade, o template vira uma pose 3D de verdade
// (corpo de um template lateral + mãos em arco em torno do ombro), vista de 3/4.
import * as THREE from 'three';
import { V3, T, SEATED, STAND, lyingBench, shoulderArc, elbowDir } from './common.js';
import { box, rod, beam, M } from '../props.js';

const Y0 = 178.5;
const seatBack = (G, { back = true, chest = false } = {}) => {
  const seat = box(36, 6, 34, M.pad, 2.6); seat.position.set(-12, Y0 - 136 - 3, 0); G.add(seat);
  G.add(beam(new V3(-12, 2, 0), new V3(-12, Y0 - 136 - 6, 0), 5.5, M.frame));
  const f = box(50, 3.5, 40, M.frame, 1); f.position.set(-12, 1.8, 0); G.add(f);
  if (back) { const b = box(6, 46, 30, M.pad, 2.4); b.position.set(-25, Y0 - 136 + 26, 0); G.add(b); G.add(beam(new V3(-29, 2, 0), new V3(-29, Y0 - 136 + 50, 0), 5, M.frame)); }
  if (chest) { const c = box(6, 34, 26, M.pad, 2.4); c.position.set(11.5, Y0 - 136 + 34, 0); G.add(c); G.add(beam(new V3(16, 2, 0), new V3(16, Y0 - 136 + 30, 0), 5, M.frame)); }
};
/** braços que giram em torno de eixos verticais acima dos ombros (voador, peck deck, crucifixo inverso) */
function swingArms({ info }, mode) {
  const G = new THREE.Group();
  seatBack(G, { back: mode !== 'rev', chest: mode === 'rev' });
  for (const s of ['R', 'L']) {
    const sg = s === 'R' ? 1 : -1, sh = info.hands[s].shoulder;
    const piv = new V3(sh.x + (mode === 'rev' ? 4 : -4), sh.y + 18, sg * (sh.z * sg + 2));
    const g = mode === 'deck' ? info.hands[s].elbow.clone().lerp(info.hands[s].grip, 0.5) : info.hands[s].grip;
    G.add(rod(piv.clone().setY(piv.y + 8), piv, 1.8, M.chrome));
    const top = new V3(g.x, piv.y, g.z);
    G.add(beam(piv, top, 3.2, M.frame, 2.6, new V3(0, 1, 0)));
    if (mode === 'deck') {
      const pad = box(4.5, 20, 7, M.pad, 2); pad.position.copy(g).add(new V3(0, 0, 0)); G.add(pad);
      G.add(beam(top, g.clone().add(new V3(0, 10, 0)), 2.6, M.frame));
    } else {
      G.add(beam(top, g.clone().add(new V3(0, 7, 0)), 2.4, M.frame));
      G.add(rod(g.clone().add(new V3(0, -6, 0)), g.clone().add(new V3(0, 6, 0)), 1.3, M.grip));
    }
  }
  const col = box(8, 140, 10, M.frame, 1.2); col.position.set(mode === 'rev' ? 22 : -34, 70, 0); G.add(col);
  return G;
}
/** cross-over: duas torres nas laterais, cabos das mãos até as roldanas (alta ou baixa) */
function crossTowers(high) {
  return ({ info, ex }) => {
    const G = new THREE.Group();
    for (const s of ['R', 'L']) {
      const sg = s === 'R' ? 1 : -1, x = -6, z = sg * 56;
      const col = box(10, 160, 12, M.frame, 1.2); col.position.set(x, 80, z); G.add(col);
      const f = box(26, 3.5, 22, M.frame, 1); f.position.set(x, 1.8, z); G.add(f);
      const an = new V3(x + 3, high ? 152 : 12, z - sg * 6);
      const g = info.hands[s].grip;
      G.add(rod(g, an, ex.gear === 'bd' ? 0.75 : 0.38, ex.gear === 'bd' ? M.band : M.cable, 8));
      G.add(rod(an.clone().setZ(an.z - 1.5), an.clone().setZ(an.z + 1.5), 2.6, M.frame));
      const a = new THREE.Vector3().crossVectors(info.hands[s].dir, info.hands[s].palm).normalize();
      G.add(rod(g.clone().addScaledVector(a, -5), g.clone().addScaledVector(a, 5), 1.2, M.grip));
    }
    return G;
  };
}
/** cadeira abdutora: assento, encosto e almofadas por fora dos joelhos */
function abductorMachine({ info }) {
  const G = new THREE.Group();
  const seat = box(34, 6, 36, M.pad, 2.6); seat.position.set(6, info.hip.y - 10, 0); G.add(seat);
  const back = box(6, 44, 32, M.pad, 2.4); back.position.set(-12, info.hip.y + 16, 0); back.rotation.z = 0.12; G.add(back);
  G.add(beam(new V3(4, 2, 0), new V3(4, info.hip.y - 13, 0), 6, M.frame));
  const f = box(60, 3.5, 64, M.frame, 1); f.position.set(6, 1.8, 0); G.add(f);
  for (const s of ['R', 'L']) {
    const sg = s === 'R' ? 1 : -1, kn = info.feet[s].knee;
    const pad = box(14, 12, 4, M.pad, 1.8); pad.position.copy(kn).add(new V3(-4, 0, sg * 6.5)); G.add(pad);
    G.add(beam(pad.position.clone().add(new V3(0, -6, sg * 2)), new V3(pad.position.x, info.hip.y - 12, sg * 8), 2.4, M.frame));
  }
  return G;
}

const quad = Object.assign({}, T.birddog.A);
export default {
  templates: {
    fly: {
      use: { A: lyingBench(), B: lyingBench(), props: T.bench.props }, gear: 'db', footZ: 16, kneeZ: 18, toeOut: 12,
      hand: 'grip', palm: 'up', handPath: shoulderArc([0, -5, 40], [3, 42, -6]), elbowAt: elbowDir([0, -6, 30]), cam: { yaw: 22, pitch: 20 },
    },
    fly_floor: {
      use: { A: Object.assign({}, T.floorpress.B, { handAt: undefined, uaL: 1 }), B: Object.assign({}, T.floorpress.B, { handAt: undefined, uaL: 1 }), props: [] },
      gear: 'db', footZ: 15, kneeZ: 17, hand: 'grip', palm: 'up', handPath: shoulderArc([-2, 7, 47], [3, 42, -6]), elbowAt: elbowDir((k) => [8 * (1 - k), -6 * (1 - k), 28]),
      mat: { len: 150, width: 70, x: 10 }, cam: { yaw: 22, pitch: 22 },
    },
    fly_machine: {
      use: { A: SEATED, B: SEATED, props: [] }, noGenericProps: true, props3d: (c) => swingArms(c, 'fly'), gear: 'none', footZ: 13, kneeZ: 14, toeOut: 8,
      hand: 'grip', palm: 'fwd', handPath: shoulderArc([4, -3, 38], [36, -3, -13]), elbowAt: elbowDir((k) => [-6 + 10 * k, -10, 26 - 10 * k]), cam: { yaw: 40, pitch: 12 },
    },
    peckdeck: {
      use: { A: SEATED, B: SEATED, props: [] }, noGenericProps: true, props3d: (c) => swingArms(c, 'deck'), gear: 'none', footZ: 13, kneeZ: 14, toeOut: 8,
      hand: 'fist', palm: 'in', handPath: shoulderArc([1, 22, 30], [20, 22, 0]), elbowAt: elbowDir((k) => [1 + 18 * k, -3, 28 - 22 * k]), cam: { yaw: 40, pitch: 12 },
    },
    rev_fly_machine: {
      use: { A: SEATED, B: SEATED, props: [] }, noGenericProps: true, props3d: (c) => swingArms(c, 'rev'), gear: 'none', footZ: 13, kneeZ: 14, toeOut: 8,
      hand: 'grip', palm: 'in', handPath: shoulderArc([36, -2, -12], [3, -2, 38]), elbowAt: elbowDir((k) => [4 - 8 * k, 6, 26]), cam: { yaw: -38, pitch: 12 },
    },
    crossover_high: {
      use: { A: STAND, B: STAND, props: [] }, noGenericProps: true, props3d: crossTowers(true), gear: 'none', footZ: 11, kneeZ: 11, toeOut: 8,
      hand: 'grip', palm: 'down', handPath: shoulderArc([6, 24, 32], [26, -30, -15]), elbowAt: elbowDir([-4, -4, 26]), cam: { yaw: 40, pitch: 8 },
    },
    crossover_low: {
      use: { A: STAND, B: STAND, props: [] }, noGenericProps: true, props3d: crossTowers(false), gear: 'none', footZ: 11, kneeZ: 11, toeOut: 8,
      hand: 'grip', palm: 'up', handPath: shoulderArc([6, -38, 28], [30, 6, -13]), elbowAt: elbowDir([-4, -12, 24]), cam: { yaw: 40, pitch: 8 },
    },
    lat_raise: { handX: 3, elbowX: -3, hand: 'grip', palm: 'down', footX: 1, kneeX: 14, cam: { yaw: 52, pitch: 8 } },
    lat_raise_cable: { handX: 6, elbowX: -3, hand: 'grip', palm: 'down', oneHand: true, cableHand: 'L', cam: { yaw: 52, pitch: 8 } },
    // sentado: as coxas abrem girando no quadril em torno do eixo vertical (joelhos e pés vão juntos para fora)
    abductor: {
      noGenericProps: true, props3d: abductorMachine, handX: 2, elbowX: -6, hand: 'grip', palm: 'in',
      params: (p) => Object.assign(p, { th: 8, sh: -6 }), legSwing: (k) => 30 * k, legSwingAxis: [0, 1, 0],
      handPath: (k, s, hand, prep, info) => info.feet[s].hip.clone().add(new V3(1, -5, s === 'R' ? 15 : -15)), cam: { yaw: 62, pitch: 18 },
    },
    abd_cable: { handX: 0, elbowX: -4, hand: { L: 'relaxed', R: 'grip' }, palm: 'in', cam: { yaw: 50, pitch: 8 } },
    side_leg: { handX: 0, elbowX: -4, hand: 'flat', flatDir: [0, 1, 0], palm: 'in', cam: { yaw: 50, pitch: 8 } },
    // o braço de baixo estendido para além da cabeça, no colchonete (antes descia para dentro do chão); o de cima no quadril
    side_abd: {
      handX: 2, elbowX: -4, hand: 'flat', footX: 1, kneeX: 2, mat: { len: 60, width: 150, x: 4, z: 0 }, cam: { yaw: 50, pitch: 16 },
      params: (p) => Object.assign(p, { y: (p.y ?? 162) - 5, ua2: -76, fa2: -84 }),
      handPath: (k, s, hand, prep, info) => (info.sh3.y < info.hip.y ? info.sh3.clone().add(new V3(3, 4, 46)) : hand),
    },
    fire_hydrant: {
      use: { A: quad, B: quad, props: [] }, params: (p) => Object.assign(p, { y: (p.y ?? 128) + 10.5, t: (p.t ?? 90) + 10 }), floorHands: true, footZ: 9, kneeZ: 9, handZ: 15, elbowZ: 15, hand: 'flat', mirrorLegs: false,
      legSwing: (k, s) => (s === 'R' ? 62 * k : 0), mat: { len: 150, width: 56, x: -10 }, cam: { yaw: -70, pitch: 22 }, // de trás: a abertura da perna fica de lado
    },
    sumo: {
      handX: 6, elbowX: 0, hand: 'grip', palm: 'in', toeOut: 30, kneeX: 10,
      oneDumbbell: (info) => info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5).add(new V3(0, -6, 0)), oneDumbbellAxis: () => new V3(0, 1, 0),
      handPath: (k, s, hand, prep, info) => info.sh3.clone().setZ(s === 'R' ? 3.5 : -3.5).add(new V3(6, -46, 0)), cam: { yaw: 50, pitch: 8 },
    },
    lat_walk: { handX: 8, elbowX: -2, hand: 'fist', palm: 'in', toeOut: 6, cam: { yaw: 50, pitch: 8 } },
    lat_lunge: { handX: 2, elbowX: -2, hand: 'grip', palm: 'in', toeOut: 10, cam: { yaw: 50, pitch: 8 } },
  },
  byId: {
    'crucifixo-inclinado': { use: { A: Object.assign({}, T.bench_incline.B, { handAt: undefined, uaL: 1 }), B: Object.assign({}, T.bench_incline.B, { handAt: undefined, uaL: 1 }), props: T.bench_incline.props } },
    'crossover-elastico': {},
  },
};
