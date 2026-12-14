// Glúteos, posteriores no chão e panturrilhas.
import * as THREE from 'three';
import { V3, ease } from './common.js';
import { box, beam, rod, M } from '../props.js';

const R2D = Math.PI / 180;
/** mãos segurando a barra apoiada no quadril (ponte / hip thrust) */
const handsOnHipBar = (k, s, hand, prep, info) => {
  const t = info.p.t ?? 180;
  const td = new V3(Math.sin(t * R2D), -Math.cos(t * R2D), 0), fwd = new V3(td.y, -td.x, 0);
  return info.hip.clone().addScaledVector(fwd, 9.5).addScaledVector(td, 3).add(new V3(0, 0, s === 'R' ? 17 : -17));
};
const MAT = { len: 150, width: 56 };
/** âncora baixa do elástico, atrás dos pés (flexão de joelho deitado no chão) */
function bandPost({ h }) {
  const G = new THREE.Group();
  const x = h.bandAnchor[0] - 100 - 2.5, y = 178.5 - h.bandAnchor[1];
  G.add(beam(new V3(x, 0, 0), new V3(x, y + 9, 0), 5, M.frame, 7));
  const f = box(22, 3, 26, M.frame, 1); f.position.set(x, 1.5, 0); G.add(f);
  G.add(rod(new V3(x + 2.5, y, -2.5), new V3(x + 2.5, y, 2.5), 1.2, M.chrome));
  return G;
}
const LYING = { footZ: 11, kneeZ: 12, handZ: 19, elbowZ: 20, hand: 'flat', flatDir: [1, 0, 0], cam: { yaw: 30, pitch: 14 } };
const CALF = { footZ: 9, kneeZ: 9, handZ: 19, elbowZ: 20, hand: 'relaxed', palm: 'in', cam: { yaw: 32, pitch: 7 } };

export default {
  templates: {
    bridge: Object.assign({}, LYING, { mat: Object.assign({ x: 10 }, MAT), gears: { bb: { hand: 'grip', palm: 'pro', handPath: handsOnHipBar }, bp: { hand: 'grip', handPath: handsOnHipBar } } }),
    bridge_far: Object.assign({}, LYING, { mat: Object.assign({ x: 12 }, MAT) }),
    bridge_uni: Object.assign({}, LYING, { mat: Object.assign({ x: 10 }, MAT), mirrorLegs: false }),
    towelcurl: Object.assign({}, LYING, { mat: Object.assign({ x: 14 }, MAT) }),
    hipthrust: Object.assign({}, LYING, { hand: 'grip', palm: 'pro', handPath: handsOnHipBar, cam: { yaw: 30, pitch: 12 } }),
    pullthrough: { footZ: 14, kneeZ: 15, toeOut: 10, handZ: 4, elbowZ: 10, hand: 'grip', palm: 'in', rope: true, cam: { yaw: -36, pitch: 9 } },
    // a canela gira de trás (-90°) para cima (-184°) por cima; no 2D (−90 → 176) ela passaria pelo chão
    donkey: { params: (p, k) => Object.assign(p, { y: (p.y ?? 128) + 10.5, t: (p.t ?? 90) + 10, sh: -90 - 94 * ease(k), ft: -90 - 180 * ease(k) }), floorHands: true, footZ: 9, kneeZ: 9, handZ: 15, elbowZ: 15, hand: 'flat', mirrorLegs: false, mat: Object.assign({ x: -10 }, MAT), cam: { yaw: -34, pitch: 12 } },
    kick_machine: { footZ: 9, kneeZ: 9, handZ: 15, elbowZ: 16, hand: 'grip', palm: 'in', mirrorLegs: false, cam: { yaw: -34, pitch: 10 } },
    kick_cable: { footZ: 9, kneeZ: 9, handZ: 17, elbowZ: 19, hand: 'grip', palm: 'in', mirrorLegs: false, cam: { yaw: -34, pitch: 8 } },
    // braços cruzados no peito, acompanhando o tronco (soltos, as mãos atravessavam o chão embaixo do banco)
    backext: {
      footZ: 9, kneeZ: 9, handZ: 5, elbowZ: 20, hand: 'relaxed', palm: 'fwd', support: false, cam: { yaw: -34, pitch: 10 },
      params: (p) => Object.assign(p, { ua: p.t - 160, fa: p.t - 15 }),
    },
    calf_stand: CALF,
    calf_step: Object.assign({}, CALF, { params: (p) => Object.assign(p, { ax: (p.ax ?? 112) + 5 }) }), // a planta do pé inteira em cima do degrau
    calf_bent: Object.assign({}, CALF, { handZ: 16, hand: 'grip' }),
    calf_seated: Object.assign({}, CALF, { handZ: 14, hand: 'grip', palm: 'down', handPath: (k, s, hand, prep, info) => info.feet[s].knee.clone().add(new V3(-3, 11.5, s === 'R' ? 8 : -8)) }),
    // pernas estendidas ao longo dos trilhos (no 2D elas apontam para baixo); só o tornozelo trabalha
    calf_legpress: {
      use: { A: { x: 72, y: 142, t: 238, ua: 340, fa: 20, th: 120, sh: 120, ft: 210 }, B: { x: 72, y: 142, t: 238, ua: 340, fa: 20, th: 120, sh: 120, ft: 166 } },
      handles: true, handPath: (k, s, hand, prep, info) => info.hip.clone().add(new V3(4, -3, s === 'R' ? 17 : -17)), footZ: 12, kneeZ: 14, toeOut: 8, handZ: 20, elbowZ: 22, hand: 'grip', palm: 'in', cam: { yaw: 30, pitch: 12 } },
    calf_machine: Object.assign({}, CALF, { handZ: 22, elbowZ: 26, hand: 'grip', palm: 'fwd' }),
    calf_smith: Object.assign({}, CALF, { skipProps: [1],  handZ: 26, elbowZ: 30, hand: 'grip', palm: 'fwd', elbowPole: [-6, -8, 0] }),
    calf_hack: Object.assign({}, CALF, { handZ: 22, elbowZ: 26, hand: 'grip', palm: 'fwd', skipProps: [1] }), // sem o trilho inclinado solto na frente do corpo
    calf_iso: CALF,
  },
  byId: {
    'glute-bridge-barra': { hand: 'grip', palm: 'pro', handPath: handsOnHipBar, elbowPole: [0, 14, 6] }, // cotovelos para cima: não entram no chão
    'elevacao-pelvica-mochila': { hand: 'grip', palm: 'down' },
    'panturrilha-sentada-mochila': {},
    'panturrilha-unilateral-em-pe': { hand: 'relaxed', mirrorLegs: false, footPath: (k, s, t) => (s === 'L' ? t.clone().add(new V3(-12, 15, 2)) : t) },
    // em casa: deitado de bruços no colchonete, elástico do tornozelo até uma âncora baixa atrás dos pés
    'flexao-joelho-elastico': {
      use: {
        A: { x: 86, y: 165, t: 90, th: 270, sh: 270, ft: 282, ua: 78, fa: 92 },
        B: { x: 86, y: 165, t: 90, th: 270, sh: 148, ft: 58, ua: 78, fa: 92 },
        props: [], pad: null,
      },
      noGenericProps: true, mat: Object.assign({ x: -20 }, MAT), hand: 'relaxed', handZ: 14, elbowZ: 18,
      bandFromAnkle: true, bandAnchor: [-28, 160], props3d: bandPost, cam: { yaw: 30, pitch: 14 },
    },
    '_custom-gluteos-db': { oneDumbbell: (info, at) => at.hip.clone(), oneDumbbellAxis: () => new V3(0, 0, 1), hand: 'grip', palm: 'down', handPath: (k, s, hand, prep, info) => { const t = info.p.t ?? 180, r = Math.PI / 180; const td = new V3(Math.sin(t * r), -Math.cos(t * r), 0), fwd = new V3(td.y, -td.x, 0); return info.hip.clone().addScaledVector(fwd, 10).addScaledVector(td, 3).add(new V3(0, 0, s === 'R' ? 8.5 : -8.5)); } },
  },
};
