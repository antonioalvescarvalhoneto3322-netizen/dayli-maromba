// Skeleton posing + CPU skinning for the MakeHuman-based athlete (model.json from build-model.mjs).
// Pose = world-space "delta" rotations per bone (rotation from the rest pose), plus where the hip midpoint goes.
// A bone without an explicit rotation follows its parent rigidly.
import * as THREE from 'three';

const V3 = THREE.Vector3, Q = THREE.Quaternion;
export { V3, Q };

export class Rig {
  constructor(model) {
    this.model = model;
    this.bones = model.bones.map((b) => ({ name: b.name, parent: b.parent, head: new V3(...b.head), tail: new V3(...b.tail) }));
    this.idx = Object.fromEntries(this.bones.map((b, i) => [b.name, i]));
    const n = model.pos.length / 3;
    this.n = n;
    this.rest = Float32Array.from(model.pos);
    this.ankleHeight = model.ankleHeight;
    // flatten weights (variable count per vertex)
    const off = new Uint32Array(n + 1);
    for (let i = 0; i < n; i++) off[i + 1] = off[i] + model.skinI[i].length;
    this.wOff = off;
    this.wIdx = new Uint16Array(off[n]);
    this.wVal = new Float32Array(off[n]);
    for (let i = 0; i < n; i++) {
      model.skinI[i].forEach((b, j) => { this.wIdx[off[i] + j] = b; this.wVal[off[i] + j] = model.skinW[i][j]; });
    }
  }
  b(name) { return this.bones[this.idx[name]]; }
  head(name) { return this.b(name).head.clone(); }
  tail(name) { return this.b(name).tail.clone(); }

  /** pose: { hip: V3 (where the rest origin goes), world: {bone: Q}, local: {bone: Q (rest-space, after parent)} } */
  solve(pose) {
    const B = this.bones, N = B.length;
    const dq = new Array(N), P = new Array(N);
    const world = pose.world || {}, local = pose.local || {};
    for (let i = 0; i < N; i++) {
      const b = B[i];
      const w = world[b.name], l = local[b.name];
      if (b.parent < 0) {
        dq[i] = (w || new Q()).clone();
        if (l) dq[i].multiply(l);
        P[i] = b.head.clone().applyQuaternion(dq[i]).add(pose.hip || new V3());
        continue;
      }
      const p = b.parent;
      if (w) dq[i] = w.clone();
      else if (l) dq[i] = dq[p].clone().multiply(l);
      else dq[i] = dq[p].clone();
      P[i] = b.head.clone().sub(B[p].head).applyQuaternion(dq[p]).add(P[p]);
    }
    this.dq = dq; this.P = P; this.M = null;
    return { dq, P };
  }
  /** posed position of a rest-space point rigidly attached to bone `name` */
  xf(name, restPt) {
    const i = this.idx[name];
    return restPt.clone().sub(this.bones[i].head).applyQuaternion(this.dq[i]).add(this.P[i]);
  }
  jointHead(name) { return this.P[this.idx[name]].clone(); }
  jointTail(name) { return this.xf(name, this.bones[this.idx[name]].tail); }

  computeMatrices() {
    const N = this.bones.length;
    const M = new Float32Array(N * 12);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      m4.makeRotationFromQuaternion(this.dq[i]);
      const e = m4.elements; // column-major
      const h = this.bones[i].head, p = this.P[i];
      const tx = p.x - (e[0] * h.x + e[4] * h.y + e[8] * h.z);
      const ty = p.y - (e[1] * h.x + e[5] * h.y + e[9] * h.z);
      const tz = p.z - (e[2] * h.x + e[6] * h.y + e[10] * h.z);
      M.set([e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], tx, ty, tz], i * 12);
    }
    this.M = M;
    return M;
  }
  /** linear blend skinning of a vertex set {rest, off, idx, val} (same layout as the body) */
  skinSet(set, out = new Float32Array(set.rest.length)) {
    const M = this.M || this.computeMatrices();
    const R = set.rest, off = set.off, wi = set.idx, wv = set.val, n = R.length / 3;
    for (let v = 0; v < n; v++) {
      const x = R[3 * v], y = R[3 * v + 1], z = R[3 * v + 2];
      let ox = 0, oy = 0, oz = 0;
      for (let k = off[v]; k < off[v + 1]; k++) {
        const w = wv[k], o = wi[k] * 12;
        ox += w * (M[o] * x + M[o + 3] * y + M[o + 6] * z + M[o + 9]);
        oy += w * (M[o + 1] * x + M[o + 4] * y + M[o + 7] * z + M[o + 10]);
        oz += w * (M[o + 2] * x + M[o + 5] * y + M[o + 8] * z + M[o + 11]);
      }
      out[3 * v] = ox; out[3 * v + 1] = oy; out[3 * v + 2] = oz;
    }
    return out;
  }
  get bodySet() { return { rest: this.rest, off: this.wOff, idx: this.wIdx, val: this.wVal }; }
  /** weights of body vertex v as a Map bone->w */
  weightsOf(v) {
    const m = new Map();
    for (let k = this.wOff[v]; k < this.wOff[v + 1]; k++) m.set(this.wIdx[k], this.wVal[k]);
    return m;
  }
  skin(out) { this.computeMatrices(); return this.skinSet(this.bodySet, out); }
}

/** pack a list of {pos:[x,y,z], w: Map bone->w} into a skinnable set */
export function makeSet(verts) {
  const n = verts.length;
  const rest = new Float32Array(n * 3);
  const off = new Uint32Array(n + 1);
  verts.forEach((v, i) => { off[i + 1] = off[i] + v.w.size; rest.set(v.pos, i * 3); });
  const idx = new Uint16Array(off[n]), val = new Float32Array(off[n]);
  verts.forEach((v, i) => {
    let k = off[i], s = 0;
    for (const w of v.w.values()) s += w;
    for (const [b, w] of v.w) { idx[k] = b; val[k] = w / (s || 1); k++; }
  });
  return { rest, off, idx, val };
}

// ---------- rotation helpers ----------
const _m = new THREE.Matrix4();
/** rotation whose x axis = dir and y axis = side (orthogonalised) */
export function frameQ(dir, side) {
  const x = dir.clone().normalize();
  let y = side.clone().sub(x.clone().multiplyScalar(side.dot(x)));
  if (y.lengthSq() < 1e-8) y = new V3(0, 1, 0).cross(x).lengthSq() > 1e-6 ? new V3(0, 1, 0).sub(x.clone().multiplyScalar(x.y)) : new V3(1, 0, 0);
  y.normalize();
  const z = new V3().crossVectors(x, y);
  _m.makeBasis(x, y, z);
  return new Q().setFromRotationMatrix(_m);
}
/** world delta that turns (restDir, restSide) into (dir, side) */
export function aim(restDir, restSide, dir, side) {
  return frameQ(dir, side).multiply(frameQ(restDir, restSide).invert());
}
export function axisAngle(axis, deg) { return new Q().setFromAxisAngle(axis.clone().normalize(), (deg * Math.PI) / 180); }

/** 2-bone IK: base B, target T, lengths a,b, pole hint K -> joint position */
export function ik2(B, T, a, b, K) {
  const d0 = T.clone().sub(B);
  let d = d0.length();
  const u = d0.clone().normalize();
  d = Math.max(Math.abs(a - b) + 1e-3, Math.min(a + b - 1e-4, d));
  const c = (a * a + d * d - b * b) / (2 * a * d);
  const al = Math.acos(Math.max(-1, Math.min(1, c)));
  let v = K.clone().sub(B);
  v.sub(u.clone().multiplyScalar(v.dot(u)));
  if (v.lengthSq() < 1e-8) v = new V3(1, 0, 0).sub(u.clone().multiplyScalar(u.x));
  v.normalize();
  const J = B.clone().add(u.clone().multiplyScalar(a * Math.cos(al))).add(v.multiplyScalar(a * Math.sin(al)));
  const E = B.clone().add(u.clone().multiplyScalar(d)); // reachable end
  return { J, E };
}
