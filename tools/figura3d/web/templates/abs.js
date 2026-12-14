// Abdômen e core.
import * as THREE from 'three';
import { V3, ease } from './common.js';
import { box, rod, beam, M } from '../props.js';

const MAT = (x = 0) => ({ len: 150, width: 56, x });
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
/** mountain climber em 3D: quadril mais alto (as coxas do corpo 3D são mais longas que as do 2D); a troca de pernas é
 *  rápida e defasada 1/32 de volta (nenhum quadro cai com as duas coxas na vertical); na troca o quadril sobe e a
 *  canela vai para trás e para cima, para o joelho e o pé não rasparem no chão */
const sharp = (x) => (x < 0.5 ? 0.5 * (2 * x) ** 2.2 : 1 - 0.5 * (2 - 2 * x) ** 2.2);
function mountainAt(k) {
  const leg = (ph) => {
    const s = sharp((1 - Math.cos(TAU * ph)) / 2), m = Math.sin(Math.PI * s);
    return { m, th: lerp(292, 436, s), sh: lerp(290, 282, s) - 40 * m, ft: lerp(22, 10, s) - 30 * m };
  };
  const l1 = leg(k + 1 / 32), l2 = leg(k + 0.5 + 1 / 32);
  return { x: 96.8, y: 137 - 8 * l1.m, t: 100 - 6 * l1.m, th: l1.th, sh: l1.sh, ft: l1.ft, th2: l2.th, sh2: l2.sh, ft2: l2.ft, handAt: [138, 174], eb: -1 };
}
/** mãos atrás da cabeça (abdominais) */
const handsBehindHead = (k, s, hand, prep, info) => {
  const t = (info.p.t ?? 180) + (info.p.hd || 0), r = Math.PI / 180;
  const td = new V3(Math.sin(t * r), -Math.cos(t * r), 0), fwd = new V3(td.y, -td.x, 0);
  return info.sh3.clone().addScaledVector(td, 13).addScaledVector(fwd, -3.5).setZ(s === 'R' ? 5 : -5);
};

/** banco declinado: rolo que prende os pés */
function footPad({ info }) {
  const G = new THREE.Group();
  const a = info.feet.R.ankle;
  G.add(rod(new V3(a.x + 4, a.y - 2, -15), new V3(a.x + 4, a.y - 2, 15), 3.4, M.pad, 24));
  return G;
}
/** barra fixa (elevação de pernas pendurado) */
function bar({ info }) {
  const G = new THREE.Group();
  const g = info.hands.R.grip;
  G.add(rod(new V3(g.x, g.y, -48), new V3(g.x, g.y, 48), 1.3, M.chrome));
  for (const s of [1, -1]) {
    G.add(beam(new V3(g.x, 0, s * 50), new V3(g.x, g.y + 8, s * 50), 6, M.frame, 6));
    const f = box(30, 3.5, 7, M.frame, 1); f.position.set(g.x, 1.8, s * 50); G.add(f);
  }
  return G;
}

export default {
  templates: {
    plank: { footZ: 6.5, kneeZ: 7.5, handZ: 8, elbowZ: 15, hand: 'fist', palm: 'in', mat: MAT(-4), cam: { yaw: 30, pitch: 9 } },
    crunch: { footZ: 11, kneeZ: 12, handZ: 4, elbowZ: 20, hand: 'relaxed', handPath: handsBehindHead, elbowPole: [0, 4, 0], mat: MAT(10), cam: { yaw: 34, pitch: 14 } },
    leg_raise: { footZ: 5, kneeZ: 6, handZ: 20, elbowZ: 21, hand: 'flat', flatDir: [1, 0, 0], mat: MAT(6), cam: { yaw: 32, pitch: 14 } },
    leg_raise_incline: { footZ: 5, kneeZ: 6, handZ: 11, elbowZ: 18, hand: 'grip', palm: 'fwd', cam: { yaw: 30, pitch: 13 } },
    // barra mais alta: pendurado, os pés não encostam no chão no começo
    hanging_raise: { params: (p) => Object.assign(p, { handAt: [100, 0] }), hang: true, footZ: 6, kneeZ: 7, handZ: 24, elbowZ: 30, hand: 'grip', palm: 'pro', noGenericProps: true, props3d: bar, support: false, cam: { yaw: 36, pitch: 4 } },
    bicycle: { footZ: 9, kneeZ: 10, handZ: 4, elbowZ: 20, hand: 'relaxed', handPath: handsBehindHead, mirrorLegs: false, torsoTwist: (k) => 14 - 28 * k, mat: MAT(8), cam: { yaw: 34, pitch: 14 } },
    mountain: { use: { at: mountainAt }, footZ: 7, kneeZ: 8, handZ: 21, elbowZ: 23, hand: 'flat', mirrorLegs: false, mat: MAT(-2), cam: { yaw: 32, pitch: 10 } },
    // ajoelhado mais longe da torre: na descida a cabeça não entra na coluna
    cable_crunch: { params: (p) => Object.assign(p, { ax: (p.ax ?? 92) - 18 }), footZ: 9, kneeZ: 9, handZ: 4, elbowZ: 12, hand: 'grip', palm: 'in', rope: true, mat: { len: 70, width: 56, x: -32 }, cam: { yaw: 32, pitch: 8 } },
    dead_bug: { footZ: 9, kneeZ: 10, handZ: 17, elbowZ: 18, hand: 'open', palm: 'in', mirrorLegs: false, mirrorArms: false, mat: MAT(8), cam: { yaw: 34, pitch: 15 } },
    situp_decline: { footZ: 7, kneeZ: 8, handZ: 6, elbowZ: 18, hand: 'relaxed', props3d: footPad, cam: { yaw: 30, pitch: 12 } },
    // a mão que sobe sai do chão espalmada e, no ar, os dedos não descem abaixo do chão
    birddog: {
      params: (p) => Object.assign(p, { y: (p.y ?? 128) + 10.5, t: (p.t ?? 90) + 10 }), floorHands: true, footZ: 9, kneeZ: 9, handZ: 15, elbowZ: 15,
      hand: { R: 'flat', L: (k) => (k < 0.05 ? 'flat' : 'open') }, handPath: (k, s, hand) => (s === 'L' && k >= 0.05 && hand.y < 13 ? hand.clone().setY(13) : hand), palm: 'in', mirrorLegs: false, mirrorArms: false, mat: MAT(-4), cam: { yaw: 34, pitch: 12 } },
    // no 2D o tronco, os braços e as pernas giravam para baixo (para dentro do chão): aqui sobem; pés esticados para trás
    superman: {
      params: (p, k) => { const e = ease(k); return Object.assign(p, { y: 166, t: 90 + 10 * e, ua: 90 + 14 * e, fa: 90 + 14 * e, th: 270 - 10 * e, sh: 270 - 12 * e, ft: 276 - 18 * e }); },
      footZ: 9, kneeZ: 10, handZ: 17, elbowZ: 18, hand: 'open', palm: 'down', mat: MAT(-4), cam: { yaw: 32, pitch: 12 },
    },
  },
  byId: {
    '_custom-abdomen-db': { oneDumbbell: (info) => info.shoulderMid.clone().addScaledVector(new V3(info.torsoDir.y, -info.torsoDir.x, 0), 9).addScaledVector(info.torsoDir, -6), oneDumbbellAxis: () => new V3(0, 0, 1), handPath: (k, s, hand, prep, info) => { const t = info.p.t ?? 180, r = Math.PI / 180; const td = new V3(Math.sin(t * r), -Math.cos(t * r), 0), fwd = new V3(td.y, -td.x, 0); return info.sh3.clone().addScaledVector(fwd, 10).addScaledVector(td, -6).setZ(s === 'R' ? 6 : -6); }, hand: 'grip', palm: 'down' },
  },
};
