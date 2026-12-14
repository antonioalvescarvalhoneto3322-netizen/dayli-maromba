// Bíceps e tríceps.
import * as THREE from 'three';
import { V3 } from './common.js';
import { box, rod, beam, M } from '../props.js';

/** mão "livre" do lado de longe: solta ao lado do quadril (exercícios unilaterais) */
const restAtSide = (k, s, hand, prep, info) => (s === 'L' ? info.sh3.clone().add(new V3(1.5, -45, -2.5)) : hand);
const restOnKnee = (k, s, hand, prep, info) => (s === 'L' ? info.feet.L.knee.clone().add(new V3(0.5, 5, -1)) : hand);

/** banco inclinado da rosca spider: o peito apoia no estofado, que termina na altura do ombro; os braços descem pela frente */
function spiderBench({ info }) {
  const G = new THREE.Group();
  const hip = info.hip.clone().setZ(0), sh = info.hands.R.shoulder.clone().setZ(0);
  const u = sh.clone().sub(hip).normalize(), n = new V3(u.y, -u.x, 0); // n: frente do peito
  const len = 46, th = 5;
  const c = sh.clone().addScaledVector(u, -6 - len / 2).addScaledVector(n, CHEST + th / 2);
  const pad = box(len, th, 30, M.pad, 2.2); pad.position.copy(c); pad.rotation.z = Math.atan2(u.y, u.x); G.add(pad);
  const foot = new V3(c.x + 6, 3.5, 0);
  G.add(beam(c.clone().addScaledVector(n, th / 2), foot, 6, M.frame));
  const base = box(56, 3.5, 40, M.frame, 1); base.position.set(foot.x - 4, 1.8, 0); G.add(base);
  return G;
}
const CHEST = 12;

/** rosca saco: o cabo encosta entre as pernas, logo abaixo da virilha, quando a reta até a barra passaria pelo corpo */
const crotchVia = (info, from, anchor) => {
  const c = info.feet.R.hip.clone().add(info.feet.L.hip).multiplyScalar(0.5).add(new V3(6, -14, 0));
  const t = (c.x - anchor.x) / (from.x - anchor.x);
  if (!(t > 0 && t < 1)) return null;
  return anchor.y + (from.y - anchor.y) * t > c.y ? c : null;
};

/** máquina de tríceps / rosca scott: alavancas dos pegadores até um eixo atrás */
const leverHandles = (pivotFn) => ({ info }) => {
  const G = new THREE.Group();
  for (const s of ['R', 'L']) {
    const g = info.hands[s].grip, sg = s === 'R' ? 1 : -1;
    const piv = pivotFn(info, s);
    G.add(rod(g.clone().setZ(g.z - sg * 5), g.clone().setZ(sg * 24), 1.3, M.grip));
    G.add(beam(new V3(g.x, g.y, sg * 24), new V3(piv.x, piv.y, sg * 24), 3, M.frame, 2.4));
    G.add(rod(new V3(piv.x, piv.y, sg * 20), new V3(piv.x, piv.y, sg * 27), 2.2, M.chrome));
  }
  return G;
};

/** paralelas: duas barras ao longo de X, na altura das mãos */
function dipBars({ info }) {
  const G = new THREE.Group();
  const y = info.hands.R.grip.y - 0.2, x = info.hands.R.grip.x;
  for (const s of [1, -1]) {
    const z = s * Math.abs(info.hands.R.grip.z);
    G.add(rod(new V3(x - 40, y, z), new V3(x + 30, y, z), 1.6, M.chrome));
    for (const xx of [x - 36, x + 26]) G.add(beam(new V3(xx, 0, z), new V3(xx, y, z), 4.4, M.frame));
    const f = box(6, 3, 18, M.frame, 1); f.position.set(x - 36, 1.5, z); G.add(f);
    const f2 = f.clone(); f2.position.x = x + 26; G.add(f2);
  }
  return G;
}

export default {
  templates: {
    curl: {
      footZ: 11, kneeZ: 11, handZ: 16.5, elbowZ: 18.5, hand: 'grip', palm: 'sup', cam: { yaw: 30, pitch: 7 },
      gears: { db: { handZ: 19.5, elbowZ: 19.5 }, cb: { handZ: 14, elbowZ: 18 }, bd: { handZ: 15, bandUnderFeet: true } },
    },
    curl_alt: { footZ: 11, handZ: 19.5, elbowZ: 19.5, hand: 'grip', palm: 'sup', cam: { yaw: 30, pitch: 7 }, mirrorArms: false },
    curl_iso: { footZ: 12, handZ: 15, elbowZ: 18, hand: 'grip', palm: 'sup', bandUnderFeet: true, cam: { yaw: 30, pitch: 7 } },
    concentration: {
      footZ: 19, kneeZ: 19, toeOut: 16, hand: { R: 'grip', L: 'relaxed' }, palm: 'sup', oneHand: true,
      handZ: (k, s) => (s === 'R' ? 9 : 14), elbowZ: (k, s) => (s === 'R' ? 11 : 18), handPath: restOnKnee, cam: { yaw: 42, pitch: 14 },
    },
    preacher: {
      footZ: 13, handZ: 14, elbowZ: 15, hand: 'grip', palm: 'sup', cam: { yaw: 28, pitch: 10 },
      gears: { mc: { props3d: leverHandles((info) => new V3(info.feet.R.knee.x + 8, info.feet.R.knee.y + 10, 0)) } },
    },
    spider: {
      use: { props: [] }, noGenericProps: true, props3d: spiderBench, params: (p) => Object.assign(p, { y: 106, footAt: [48, 174] }),
      footZ: 12, handZ: 17, elbowZ: 18, hand: 'grip', palm: 'sup', cam: { yaw: 34, pitch: 12 },
    },
    pushdown: { footZ: 11, kneeZ: 11, handZ: 8, elbowZ: 16, hand: 'grip', palm: 'pro', cam: { yaw: 30, pitch: 8 } },
    tri_machine: {
      footZ: 13, handZ: 20, elbowZ: 19, hand: 'grip', palm: 'neutral', cam: { yaw: 32, pitch: 10 },
      props3d: leverHandles((info, s) => info.hands[s].shoulder.clone().add(new V3(-4, 6, 0))),
    },
    overhead: {
      footZ: 11, handZ: 3, elbowZ: 9, hand: 'grip', palm: 'up', cam: { yaw: 30, pitch: 8 },
      gears: {
        db: { oneDumbbell: (info) => info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5).add(new V3(0, -3, 0)), oneDumbbellAxis: (info) => info.hands.R.dir.clone().negate() },
        bd: { bandUnderFeet: true },
      },
    },
    overhead_one: {
      footZ: 11, handZ: (k, s) => (s === 'R' ? 12 : 18), elbowZ: (k, s) => (s === 'R' ? 10 : 20), hand: { R: 'grip', L: 'relaxed' }, palm: 'in', oneHand: true, cam: { yaw: 32, pitch: 8 },
    },
    skull: {
      footZ: 15, kneeZ: 17, handZ: 9, elbowZ: 11, hand: 'grip', palm: 'pro', cam: { yaw: 26, pitch: 16 },
      gears: { db: { handZ: 12, palm: 'neutral' } },
    },
    kickback: { footZ: 12, kneeZ: 12, handZ: 19, elbowZ: 18, hand: 'grip', palm: 'in', cam: { yaw: 30, pitch: 9 } },
    dips: {
      hang: true, footZ: 6, kneeZ: 7, handZ: 23, elbowZ: 24, hand: 'grip', palm: 'in', noGenericProps: true, props3d: dipBars, cam: { yaw: 36, pitch: 6 },
    },
    benchdip: { footZ: 9, kneeZ: 9, handZ: 16, elbowZ: 15, hand: 'flat', cam: { yaw: 34, pitch: 10 } },
  },
  byId: {
    'rosca-martelo': { palm: 'in' },
    'rosca-martelo-corda': { palm: 'in', handZ: 9 },
    // rosca saco: de costas para a polia e de frente para a câmera; o cabo vem de trás por entre as pernas até a barra
    'rosca-cabo': { footZ: 14, kneeZ: 14, bandAnchor: [50, 172], cableVia: crotchVia, cableR: 0.7, cam: { yaw: 60, pitch: 5 } },
    'rosca-inversa-barra': { palm: 'pro' },
    'triceps-pulley-corda': { palm: 'in', handZ: 7 },
    'triceps-supinado-polia': { palm: 'sup' },
    'triceps-unilateral-polia': { oneHand: true, hand: { R: 'grip', L: 'relaxed' }, handZ: (k, s) => (s === 'R' ? 12 : 19), handPath: restAtSide },
    'triceps-pulley-elastico': { handZ: 9 },
    'rosca-scott-barra-w': { handZ: 12 },
    '_custom-triceps-bw': { tplAs: 'benchdip', footZ: 9, kneeZ: 9, handZ: 16, elbowZ: 15, hand: 'flat', cam: { yaw: 34, pitch: 10 } },
    '_custom-triceps-db': { tplAs: 'overhead', footZ: 11, handZ: 3, elbowZ: 9, hand: 'grip', palm: 'up', cam: { yaw: 30, pitch: 8 }, oneDumbbell: (info) => info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5).add(new V3(0, -3, 0)), oneDumbbellAxis: (info) => info.hands.R.dir.clone().negate() },
  },
};
