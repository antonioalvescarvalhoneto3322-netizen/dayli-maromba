// Pernas: agachamentos, leg press, hack, afundos, cadeiras extensora/flexora, stiff, good morning.
import * as THREE from 'three';
import { V3 } from './common.js';
import { box, rod, beam, M } from '../props.js';

const SQ = { footZ: 14, kneeZ: 16.5, toeOut: 14, cam: { yaw: 36, pitch: 8 } };
const BARBACK = Object.assign({}, SQ, { handZ: 26, elbowZ: 30, hand: 'grip', palm: 'fwd', elbowPole: [-6, -8, 0] });

/** hack: trilhos inclinados, encosto que acompanha as costas, ombreiras e plataforma dos pés */
function hackMachine({ info, tpl }) {
  const G = new THREE.Group();
  const rail = (tpl.props || []).find((p) => p.l && p.c === 'metal');
  const a = new V3(rail.l[0] - 100, 178.5 - rail.l[1], 0), b = new V3(rail.l[2] - 100, 178.5 - rail.l[3], 0);
  for (const s of [1, -1]) G.add(rod(a.clone().setZ(s * 17), b.clone().setZ(s * 17), 1.4, M.chrome));
  const t = info.torsoDir.clone().normalize();
  const back = new V3(t.y, -t.x, 0).negate();
  // encosto atrás das costas, paralelo ao tronco
  const c = info.hip.clone().addScaledVector(t, 22).addScaledVector(back, 9.5);
  const pad = box(5, 40, 26, M.pad, 2.2);
  pad.quaternion.setFromUnitVectors(new V3(0, 1, 0), t);
  pad.position.copy(c);
  G.add(pad);
  for (const s of [1, -1]) {
    const sh = info.hands[s === 1 ? 'R' : 'L'].shoulder.clone().addScaledVector(t, 6.5);
    const sp = box(9, 4, 8, M.pad, 1.8); sp.position.copy(sh); sp.quaternion.copy(pad.quaternion); G.add(sp);
  }
  const base = box(70, 4, 50, M.frame, 1.2); base.position.set((a.x + 30) / 1.2, 2, 0); G.add(base);
  return G;
}

export default {
  templates: {
    squat: BARBACK,
    squat_front: Object.assign({}, SQ, { handZ: 15, elbowZ: 16, hand: 'grip', palm: 'up', elbowPole: [14, 6, 0] }),
    squat_goblet: Object.assign({}, SQ, {
      handZ: 4.5, elbowZ: 12, hand: 'grip', palm: 'up',
      oneDumbbell: (info) => info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5).add(new V3(0, -2, 0)), oneDumbbellAxis: (info) => info.torsoDir.clone(),
    }),
    squat_air: Object.assign({}, SQ, { handZ: 14, elbowZ: 15, hand: 'open', palm: 'down' }),
    squat_band: Object.assign({}, SQ, { handZ: 17, elbowZ: 19, hand: 'grip', palm: 'in', bandUnderFeet: true }),
    squat_smith: Object.assign({}, BARBACK, { noGenericProps: true }),
    squat_jump: Object.assign({}, SQ, { handZ: 18, elbowZ: 20, hand: 'open', palm: 'in' }),
    wallsit: Object.assign({}, SQ, { footZ: 12, kneeZ: 13, toeOut: 8, hand: 'relaxed', handZ: 20, wallProps: [0], propDepth: { 0: 110 }, support: false, lookAhead: false, cam: { yaw: 40, pitch: 9 } }),
    legpress: { handles: true, handPath: (k, s, hand, prep, info) => info.hip.clone().add(new V3(4, -3, s === 'R' ? 17 : -17)), footZ: 12, kneeZ: 15, toeOut: 10, handZ: 20, elbowZ: 22, hand: 'grip', palm: 'in', cam: { yaw: 30, pitch: 12 } },
    hack: Object.assign({}, BARBACK, { handZ: 22, elbowZ: 24, palm: 'back', noGenericProps: false, skipProps: [0, 1], props3d: hackMachine, support: false, cam: { yaw: 36, pitch: 9 } }),
    lunge: { footZ: 9, kneeZ: 10, toeOut: 4, handZ: 19, elbowZ: 20, hand: 'relaxed', palm: 'in', mirrorLegs: false, cam: { yaw: 34, pitch: 8 } },
    lunge_smith: Object.assign({}, BARBACK, { noGenericProps: true,  footZ: 9, kneeZ: 10, toeOut: 4, mirrorLegs: false }),
    bulgarian: { footZ: 9, kneeZ: 10, toeOut: 4, handZ: 19, elbowZ: 20, hand: 'grip', palm: 'in', mirrorLegs: false, cam: { yaw: 34, pitch: 8 } },
    stepup: { footZ: 9, kneeZ: 10, toeOut: 4, handZ: 19, elbowZ: 20, hand: 'grip', palm: 'in', mirrorLegs: false, cam: { yaw: 34, pitch: 8 } },
    pistol: { footZ: 4, kneeZ: 6, toeOut: 8, handZ: 12, elbowZ: 14, hand: 'open', palm: 'down', mirrorLegs: false, cam: { yaw: 36, pitch: 8 } },
    legext: { footZ: 9, kneeZ: 10, handZ: 22, elbowZ: 22, hand: 'grip', palm: 'in', handPath: (k, s, hand, prep, info) => info.feet[s].hip.clone().add(new V3(-2, -6, s === 'R' ? 13 : -13)), cam: { yaw: 32, pitch: 10 } },
    legcurl_prone: { footZ: 8, kneeZ: 9, handZ: 14, elbowZ: 18, hand: 'grip', palm: 'in', cam: { yaw: 30, pitch: 14 } },
    legcurl_seated: { footZ: 9, kneeZ: 10, handZ: 22, elbowZ: 22, hand: 'grip', palm: 'in', handPath: (k, s, hand, prep, info) => info.feet[s].hip.clone().add(new V3(-2, -6, s === 'R' ? 13 : -13)), cam: { yaw: 32, pitch: 10 } },
    legcurl_stand: { footZ: 9, kneeZ: 9, handZ: 16, elbowZ: 18, hand: 'grip', palm: 'in', mirrorLegs: false, padBoth: false, cam: { yaw: 34, pitch: 8 } },
    nordic: { footZ: 8, kneeZ: 8, handZ: 16, elbowZ: 18, hand: 'open', palm: 'fwd', mat: { len: 110, width: 56, x: -10 }, support: false, cam: { yaw: 34, pitch: 9 } },
    hinge: { footZ: 11, kneeZ: 11, handZ: 15, elbowZ: 16, hand: 'grip', palm: 'back', lookAhead: 0.35, cam: { yaw: 34, pitch: 9 }, gears: { db: { palm: 'back', handZ: 13 } } },
    goodmorning: Object.assign({}, BARBACK, { footZ: 12, kneeZ: 12, toeOut: 8, lookAhead: 0.35 }),
    goodmorning_bw: { footZ: 12, kneeZ: 12, toeOut: 8, handZ: 10, elbowZ: 24, hand: 'relaxed', palm: 'fwd', lookAhead: 0.35, elbowPole: [-4, 4, 0], cam: { yaw: 34, pitch: 9 } },
  },
  byId: {
    'agachamento-mochila': {},
    'stiff-mochila': { gear: 'bp' },
  },
};
