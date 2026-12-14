// Peito: flexões, supinos, chest press, pullover. (Crucifixos e voador estão em front-views.js.)
import * as THREE from 'three';
import { V3 } from './common.js';
import { rod, beam, M } from '../props.js';

const PUSH = { footZ: 6, kneeZ: 7.5, handZ: 22, elbowZ: 24, hand: 'flat', cam: { yaw: 32, pitch: 9 } };
const BENCH = { footZ: 16, kneeZ: 18, toeOut: 12, handZ: 24, elbowZ: 26, hand: 'grip', palm: 'pro', cam: { yaw: 26, pitch: 17 }, gears: { db: { handZ: 21, elbowZ: 26 } } };

/** chest press: braços da máquina saem de um eixo acima e atrás do ombro até os pegadores */
function chestPressArms({ info }) {
  const G = new THREE.Group();
  for (const s of ['R', 'L']) {
    const g = info.hands[s].grip, sg = s === 'R' ? 1 : -1, sh = info.hands[s].shoulder;
    const piv = new V3(sh.x - 12, sh.y + 26, sg * 27);
    G.add(rod(new V3(g.x, g.y - 6, g.z), new V3(g.x, g.y + 6, g.z), 1.3, M.grip));
    G.add(beam(new V3(g.x, g.y + 5, sg * 27), piv, 3.2, M.frame, 2.6));
    G.add(beam(new V3(g.x, g.y + 5, g.z), new V3(g.x, g.y + 5, sg * 27), 2.4, M.frame, 2.4));
    G.add(rod(piv.clone().setZ(sg * 22), piv.clone().setZ(sg * 31), 2.2, M.chrome));
    G.add(beam(new V3(sh.x - 16, 0, sg * 30), piv.clone().setZ(sg * 30), 5, M.frame));
  }
  return G;
}

export default {
  templates: {
    pushup: PUSH,
    pushup_knee: Object.assign({}, PUSH, { mat: { len: 150, width: 56, x: 6 }, toeBend: 0 }),
    pushup_incline: Object.assign({}, PUSH, { cam: { yaw: 30, pitch: 10 } }),
    pushup_decline: Object.assign({}, PUSH, { cam: { yaw: 30, pitch: 9 } }),
    bench: BENCH,
    bench_incline: Object.assign({}, BENCH, { cam: { yaw: 28, pitch: 14 } }),
    bench_decline: Object.assign({}, BENCH, { footZ: 9, kneeZ: 10, cam: { yaw: 28, pitch: 14 } }),
    floorpress: Object.assign({}, BENCH, { gears: {}, handZ: 21, elbowZ: 28, mat: { len: 150, width: 56, x: 8 } }),
    chestpress: { footZ: 13, kneeZ: 13, handZ: 18, elbowZ: 26, hand: 'grip', palm: 'in', props3d: chestPressArms, cam: { yaw: 30, pitch: 10 } },
    pullover: {
      footZ: 16, kneeZ: 18, handZ: 3, elbowZ: 12, hand: 'grip', palm: 'up', cam: { yaw: 26, pitch: 16 },
      oneDumbbell: (info) => info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5).addScaledVector(info.hands.R.dir, 2),
      oneDumbbellAxis: (info) => info.hands.R.dir.clone(),
    },
  },
  byId: {
    'flexao-diamante': { handZ: 4, elbowZ: 18, flatDir: (k, s) => [1, 0, s === 'R' ? -0.5 : 0.5] },
    'flexao-fechada': { handZ: 14, elbowZ: 18 },
    'flexao-aberta': { handZ: 31, elbowZ: 36 },
    'flexao-archer': { handZ: 33, elbowZ: 36 },
    // no fim do empurrão o corpo sobe mais e as mãos saem do chão
    'flexao-explosiva': {
      params: (p, k) => {
        const j = Math.min(1, Math.max(0, (k - 0.7) / 0.3)) ** 2;
        return Object.assign(p, { t: p.t + 7 * j, th: p.th + 7 * j, sh: p.sh + 7 * j, handAt: [138 + 2 * j, 174 - 10 * j] });
      },
    },
    'supino-reto-halteres': { handZ: 21 },
    'supino-inclinado-halteres': { handZ: 21 },
    '_custom-peito-db': { tplAs: 'floorpress', footZ: 16, kneeZ: 18, toeOut: 12, handZ: 21, elbowZ: 28, hand: 'grip', palm: 'pro', mat: { len: 150, width: 56, x: 8 }, cam: { yaw: 26, pitch: 17 } },
  },
};
