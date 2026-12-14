// Ombros e antebraços.
import * as THREE from 'three';
import { V3 } from './common.js';
import { rod, beam, M } from '../props.js';

/** desenvolvimento na máquina: pegadores em alavancas que sobem de um eixo atrás do encosto */
function pressMachine({ info, ex }) {
  const G = new THREE.Group();
  if (ex.gear !== 'mc') return G;
  for (const s of ['R', 'L']) {
    const g = info.hands[s].grip, sg = s === 'R' ? 1 : -1, sh = info.hands[s].shoulder;
    const piv = new V3(sh.x - 14, sh.y - 6, sg * 28);
    G.add(rod(new V3(g.x, g.y - 5, g.z), new V3(g.x, g.y + 5, g.z), 1.3, M.grip));
    G.add(beam(new V3(g.x, g.y, g.z), new V3(g.x, g.y, sg * 28), 2.4, M.frame, 2.4));
    G.add(beam(new V3(g.x, g.y, sg * 28), piv, 3.2, M.frame, 2.6));
    G.add(rod(piv.clone().setZ(sg * 24), piv.clone().setZ(sg * 32), 2.2, M.chrome));
  }
  return G;
}

export default {
  templates: {
    press: { footZ: 14, kneeZ: 15, toeOut: 10, handZ: 25, elbowZ: 30, hand: 'grip', palm: 'fwd', props3d: pressMachine, cam: { yaw: 34, pitch: 8 }, gears: { db: { handZ: 24 }, mc: { handZ: 24, palm: 'in' } } },
    press_arnold: { footZ: 14, kneeZ: 15, toeOut: 10, handZ: (k) => 9 + 15 * k, elbowZ: (k) => 12 + 18 * k, hand: 'grip', palm: (k) => (k < 0.5 ? 'back' : 'fwd'), cam: { yaw: 34, pitch: 8 } },
    front_raise: { footZ: 11, handZ: 15, elbowZ: 16, hand: 'grip', palm: 'down', cam: { yaw: 32, pitch: 7 }, gears: { bb: { handZ: 17 } } },
    rev_fly: { footZ: 12, kneeZ: 12, handZ: 2, elbowZ: 8, hand: 'grip', palm: 'in', lookAhead: 0.3, cam: { yaw: -20, pitch: 24 } },
    upright_row: { footZ: 11, handZ: 9, elbowZ: 30, hand: 'grip', palm: 'back', elbowPole: [-2, 6, 0], cam: { yaw: 32, pitch: 7 } },
    wrist_curl: { footZ: 12, kneeZ: 12, handZ: 12, elbowZ: 12, hand: 'grip', palm: 'up', barKind: 'short', cam: { yaw: 36, pitch: 14 }, gears: { db: { handZ: 13 } } },
    wrist_curl_rev: { footZ: 12, kneeZ: 12, handZ: 12, elbowZ: 12, hand: 'grip', palm: 'down', barKind: 'short', cam: { yaw: 36, pitch: 14 }, gears: { db: { handZ: 13 } } },
    farmer: { footZ: 9, kneeZ: 9, handZ: 21, elbowZ: 21, hand: 'grip', palm: 'in', mirrorLegs: false, mirrorArms: false, cam: { yaw: 32, pitch: 7 } },
    plate_pinch: { footZ: 12, kneeZ: 12, handZ: 21, elbowZ: 21, hand: 'pinch', palm: 'in', cam: { yaw: 32, pitch: 7 } },
    gripper: { footZ: 11, handZ: 17, elbowZ: 20, hand: 'grip', palm: 'in', cam: { yaw: 32, pitch: 7 } },
  },
  byId: {
    'desenvolvimento-halteres': { palm: 'fwd' },
    'elevacao-frontal-barra': { handZ: 17 },
    'rosca-punho-halteres': { palm: 'up' },
    'extensao-punho-halteres': { palm: 'down' },
  },
};
