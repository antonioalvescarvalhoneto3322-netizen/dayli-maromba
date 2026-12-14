// Peças comuns das dicas por família: corpos-base (sentado, deitado no banco, em pé), arcos de mão em 3D.
import * as THREE from 'three';
import { E, ease } from '../retarget.js';

export const V3 = THREE.Vector3;
export { E, ease };
export const T = E.TPL;
export const SEATED = { x: 88, y: 128, t: 180, footAt: [128, 174], kb: 1, ua: 0, fa: 0 };
export const STAND = { x: 100, y: 99, t: 180, ua: 0, fa: 0, footAt: [103, 174], footAt2: [99, 174], kb: 1, kb2: 1, ft: 90 };
export const lyingBench = () => Object.assign({}, T.bench.B, { handAt: undefined, uaL: 1 });

/** mão num arco em torno do ombro: de a(lado) até b(lado), vetores relativos ao ombro com z para fora (+ = lado do braço) */
export function shoulderArc(a, b, { e = ease } = {}) {
  return (k, s, hand, prep, info) => {
    const sg = s === 'R' ? 1 : -1;
    const va = new V3(a[0], a[1], a[2] * sg), vb = new V3(b[0], b[1], b[2] * sg);
    const la = va.length(), lb = vb.length();
    const t = e(k);
    const qa = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), va.clone().normalize());
    const qb = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), vb.clone().normalize());
    const d = new V3(1, 0, 0).applyQuaternion(qa.clone().slerp(qb, t));
    return info.sh3.clone().addScaledVector(d, la + (lb - la) * t);
  };
}
/** cotovelo apontando numa direção relativa ao ombro (z para fora) */
export const elbowDir = (v) => (k, s, hand, info) => {
  const sg = s === 'R' ? 1 : -1;
  const w = typeof v === 'function' ? v(k) : v;
  return info.sh3.clone().add(new V3(w[0], w[1], w[2] * sg));
};
