// Outfit generated from the body surface (rest pose): every garment is a clipped, offset and slightly
// "shrink-wrapped" copy of body triangles, so it inherits the body's skin weights and deforms with it.
// Also: hair, eyes, eyebrows/lips/socks painted on the skin, and the muscle-highlight masks.
import * as THREE from 'three';
import { V3, makeSet } from './rig.js';

export const COLORS = {
  skin: '#E4B293', shirt: '#2650E0', shorts: '#232A3B', shoe: '#2A303D', sole: '#F2F3F5', sock: '#F4F4F2',
  hair: '#2A1D16', brow: '#3A2A22', lip: '#B66F62', prim: '#E0303A', sec: '#F2A3A8', iris: '#4A3222', sclera: '#F3EFEA',
};
const col = (h) => new THREE.Color(h); // THREE.Color parses hex as sRGB and stores linear values
// smooth 3D value noise (deterministic), used for fabric folds
function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  let s = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++) {
    s += hash3(xi + dx, yi + dy, zi + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
  }
  return s * 2 - 1;
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildOutfit(rig) {
  const m = rig.model, P = rig.rest, n = rig.n;
  const bodyFaces = m.groups.body;
  const tris = [];
  for (const f of bodyFaces) { tris.push([f[0], f[1], f[2]]); if (f.length === 4) tris.push([f[0], f[2], f[3]]); }
  // rest normals (area weighted)
  const N = new Float32Array(n * 3);
  const a = new V3(), b = new V3(), c = new V3();
  for (const [i, j, k] of tris) {
    a.fromArray(P, 3 * i); b.fromArray(P, 3 * j); c.fromArray(P, 3 * k);
    const fn = b.clone().sub(a).cross(c.clone().sub(a));
    for (const v of [i, j, k]) { N[3 * v] += fn.x; N[3 * v + 1] += fn.y; N[3 * v + 2] += fn.z; }
  }
  for (let v = 0; v < n; v++) { const l = Math.hypot(N[3 * v], N[3 * v + 1], N[3 * v + 2]) || 1; N[3 * v] /= l; N[3 * v + 1] /= l; N[3 * v + 2] /= l; }
  const pos = (v) => new V3(P[3 * v], P[3 * v + 1], P[3 * v + 2]);
  const nor = (v) => new V3(N[3 * v], N[3 * v + 1], N[3 * v + 2]);

  // limb membership from weights
  const bn = rig.bones.map((x) => x.name);
  const isArm = bn.map((x) => /^(upperarm|lowerarm|wrist|finger|metacarpal)/.test(x));
  const isLeg = bn.map((x) => /^(upperleg|lowerleg|foot|toe)/.test(x));
  const isHead = bn.map((x) => /^(head|jaw|eye|special0[3-6]|oris|levator|risorius|orbicularis|oculi|temporalis|tongue)/.test(x) || x === 'neck03');
  const armness = new Float32Array(n), legness = new Float32Array(n), headness = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    for (let k = rig.wOff[v]; k < rig.wOff[v + 1]; k++) {
      const bi = rig.wIdx[k], w = rig.wVal[k];
      if (isArm[bi]) armness[v] += w;
      if (isLeg[bi]) legness[v] += w;
      if (isHead[bi]) headness[v] += w;
    }
  }
  const J = (name) => rig.head(name);
  const side = (v) => (P[3 * v + 2] >= 0 ? 'R' : 'L');
  const sh = { R: J('upperarm01.R'), L: J('upperarm01.L') };
  const uaDir = { R: J('lowerarm01.R').sub(sh.R).normalize(), L: J('lowerarm01.L').sub(sh.L).normalize() };
  const hipJ = { R: J('upperleg01.R'), L: J('upperleg01.L') };
  const thDir = { R: J('lowerleg01.R').sub(hipJ.R).normalize(), L: J('lowerleg01.L').sub(hipJ.L).normalize() };
  const ankY = J('foot.R').y;
  let footMin = 1e9;
  for (let v = 0; v < n; v++) if (legness[v] > 0.5) footMin = Math.min(footMin, P[3 * v + 1]);

  // ---------- region fields (negative = inside) ----------
  const neckC = J('neck01');
  const shirtF = new Float32Array(n), shortsF = new Float32Array(n), shoeF = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const p = pos(v), s = side(v);
    // shirt
    const hem = 4.2 - p.y; // hem a little above the hip joints
    const planeD = (p.y - (44.2 + (neckC.x - p.x) * 0.24)); // collar plane, lower in front
    const r = Math.hypot(p.x - neckC.x - 0.6, p.z);
    const collar = Math.min(planeD, 7.4 - r);
    const top = p.y - 49.5;
    const proj = p.clone().sub(sh[s]).dot(uaDir[s]);
    const sleeve = proj - 9.6 - (1 - sstep(0.3, 0.7, armness[v])) * 200;
    shirtF[v] = Math.max(hem, collar, top, sleeve, headness[v] > 0.5 ? 1 : -1e9);
    // shorts
    const waist = p.y - 10.5;
    const tproj = p.clone().sub(hipJ[s]).dot(thDir[s]);
    const leg = tproj - 17.5 - (1 - sstep(0.3, 0.7, legness[v])) * 200;
    shortsF[v] = Math.max(waist, leg, armness[v] > 0.3 ? 1 : -1e9);
    // shoes
    shoeF[v] = legness[v] > 0.5 ? p.y - (ankY - 0.9) : 1;
  }

  // ---------- muscle masks on body vertices ----------
  const masks = muscleMasks(rig, P, N, armness, legness, headness, { sh, uaDir, hipJ, thDir });

  // ---------- body colours (skin, socks, brows, lips) ----------
  const skinC = col(COLORS.skin), sockC = col(COLORS.sock), browC = col(COLORS.brow), lipC = col(COLORS.lip);
  const eyeR = J('eye.R');
  const hairF = hairField(rig, headness);
  const bodyBase = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const p = pos(v);
    let cc = skinC.clone();
    // subtle skin variation: slightly redder cheeks/ears/knuckles is overkill; keep uniform
    if (headness[v] > 0.5) {
      // scalp under the hair edge: darker, so the hairline reads soft
      if (hairF[v] < 0.9) cc.lerp(col(COLORS.hair), 0.55 * (1 - sstep(-0.2, 0.9, hairF[v])));
      // eyebrows: arch above each eye, on the front of the face
      const az = Math.abs(p.z);
      const browY = eyeR.y + 1.55 + 0.35 * Math.sin(Math.PI * sstep(0.8, 5.4, az));
      const wB = sstep(10.2, 11.2, p.x) * sstep(0.7, 1.3, az) * (1 - sstep(4.6, 5.6, az)) * (1 - sstep(0.32, 0.62, Math.abs(p.y - browY)));
      cc.lerp(browC, 0.85 * wB);
      // lips
      const wL = sstep(12.2, 12.9, p.x) * (1 - sstep(1.6, 2.4, az)) * (1 - sstep(0.55, 0.95, Math.abs(p.y - 51.75)));
      cc.lerp(lipC, 0.42 * wL);
    }
    bodyBase.set([cc.r, cc.g, cc.b], 3 * v);
  }

  const ctx = { rig, P, N, tris, pos, nor, footMin, ankY, masks };
  const shirt = shellPart(ctx, shirtF, { name: 'shirt', folds: (p) => 0.22 + 0.45 * sstep(26, 8, p.y), thick: 0.8, loose: (p) => 0.35 * sstep(28, 12, p.y), smooth: 6, color: COLORS.shirt, hemBand: 0.9, hemDark: 0.82 });
  const shorts = shellPart(ctx, shortsF, { name: 'shorts', folds: (p) => 0.2 + 0.3 * sstep(-4, -14, p.y), thick: 0.75, loose: (p) => 0.6 * sstep(-2, -14, p.y), smooth: 6, color: COLORS.shorts, hemBand: 0.8, hemDark: 0.75 });
  const sockF = new Float32Array(n);
  for (let v = 0; v < n; v++) sockF[v] = legness[v] > 0.5 ? Math.max(P[3 * v + 1] - (ankY + 5.0), ankY - 0.7 - P[3 * v + 1]) : 1;
  const socks = shellPart(ctx, sockF, { name: 'shorts', thick: 0.22, smooth: 2, color: COLORS.sock, hemBand: 0.7, hemDark: 0.9, rimInset: 0.02 });
  socks.material = 'sock';
  const shoes = ['R', 'L'].map((sd) => shoePart(rig, sd, legness, footMin, ankY));
  // hide the bare foot inside the shoe (pull it towards the foot axis)
  for (let v = 0; v < n; v++) {
    if (legness[v] > 0.5 && P[3 * v + 1] < ankY - 0.5) {
      const sd = P[3 * v + 2] >= 0 ? 'R' : 'L';
      const c = J('foot.' + sd);
      P[3 * v + 2] = c.z + (P[3 * v + 2] - c.z) * 0.8;
      P[3 * v + 1] = footMin + 0.6 + (P[3 * v + 1] - footMin - 0.6) * 0.8;
    }
  }
  const hair = shellPart(ctx, hairF, { name: 'hair', thick: 0.5, loose: (p) => 0.55 * sstep(60.5, 65.5, p.y), smooth: 5, color: COLORS.hair, rimInset: 0.05, grain: 0.12 });
  const eyes = eyeParts(rig);
  return { bodyBase, masks, parts: [shirt, shorts, socks, ...shoes, hair, ...eyes], footMin, armness, legness };
}

// ---------- garments ----------
function shellPart(ctx, F, o) {
  const { rig, P, N, tris } = ctx;
  // clip triangles to F < 0; vertices: original or edge points (deduplicated)
  const keyMap = new Map(), verts = [];
  const getV = (i, j, t) => {
    const key = j == null ? 'v' + i : (i < j ? `e${i}_${j}` : `e${j}_${i}`);
    let id = keyMap.get(key);
    if (id == null) {
      id = verts.length;
      if (j == null) verts.push({ src: [[i, 1]], f: F[i] });
      else verts.push({ src: [[i, 1 - t], [j, t]], f: 0 });
      keyMap.set(key, id);
    }
    return id;
  };
  const out = [];
  for (const t of tris) {
    const fv = t.map((v) => F[v]);
    if (fv.every((x) => x >= 0)) continue;
    const poly = [];
    for (let e = 0; e < 3; e++) {
      const i = t[e], j = t[(e + 1) % 3], fi = fv[e], fj = fv[(e + 1) % 3];
      if (fi < 0) poly.push(getV(i));
      if ((fi < 0) !== (fj < 0)) poly.push(getV(i, j, fi / (fi - fj)));
    }
    for (let q = 1; q + 1 < poly.length; q++) out.push([poly[0], poly[q], poly[q + 1]]);
  }
  // rest position / normal / weights of each shell vertex
  const nV = verts.length;
  const base = [], nrm = [], wts = [], srcPos = [], fld = [];
  for (const vt of verts) {
    const p = new V3(), nn = new V3(), w = new Map();
    let f = 0;
    for (const [i, l] of vt.src) {
      p.x += l * P[3 * i]; p.y += l * P[3 * i + 1]; p.z += l * P[3 * i + 2];
      nn.x += l * N[3 * i]; nn.y += l * N[3 * i + 1]; nn.z += l * N[3 * i + 2];
      for (let k = rig.wOff[i]; k < rig.wOff[i + 1]; k++) w.set(rig.wIdx[k], (w.get(rig.wIdx[k]) || 0) + l * rig.wVal[k]);
      f += l * F[i];
    }
    nn.normalize();
    base.push(p); nrm.push(nn); wts.push(w); srcPos.push(p.clone()); fld.push(Math.min(0, f));
  }
  // adjacency + boundary
  const adj = Array.from({ length: nV }, () => new Set());
  const edgeCount = new Map();
  for (const [x, y, z] of out) {
    for (const [u, v] of [[x, y], [y, z], [z, x]]) {
      adj[u].add(v); adj[v].add(u);
      const k = u < v ? u + '_' + v : v + '_' + u;
      edgeCount.set(k, (edgeCount.get(k) || 0) + 1);
    }
  }
  const bEdges = [];
  const onB = new Uint8Array(nV);
  for (const [x, y, z] of out) for (const [u, v] of [[x, y], [y, z], [z, x]]) {
    const k = u < v ? u + '_' + v : v + '_' + u;
    if (edgeCount.get(k) === 1) { bEdges.push([u, v]); onB[u] = 1; onB[v] = 1; }
  }
  const bAdj = Array.from({ length: nV }, () => []);
  for (const [u, v] of bEdges) { bAdj[u].push(v); bAdj[v].push(u); }
  // offset + shrink-wrap smoothing with minimum thickness
  const thick = base.map((p) => o.thick + (o.loose ? o.loose(p) : 0));
  let S = base.map((p, i) => p.clone().addScaledVector(nrm[i], thick[i]));
  if (o.folds) {
    // fabric: soft irregular folds (stretched noise), stronger where the garment hangs loose
    S.forEach((q, i) => {
      const p = base[i];
      const amp = o.folds(p);
      if (!amp) return;
      const nz = vnoise(p.x * 0.16, p.y * 0.42, p.z * 0.16) * 0.7 + vnoise(p.x * 0.33, p.y * 0.8, p.z * 0.33) * 0.3;
      q.addScaledVector(nrm[i], amp * (0.55 + 0.45 * nz));
    });
  }
  for (let it = 0; it < (o.smooth || 0); it++) {
    const S2 = S.map((p, i) => {
      const nb = onB[i] ? bAdj[i] : [...adj[i]];
      if (!nb.length) return p.clone();
      const avg = new V3();
      for (const j of nb) avg.add(S[j]);
      avg.multiplyScalar(1 / nb.length);
      return p.clone().lerp(avg, 0.5);
    });
    S = S2.map((p, i) => {
      const d = p.clone().sub(base[i]).dot(nrm[i]);
      if (d < thick[i] * 0.9) p.addScaledVector(nrm[i], thick[i] * 0.9 - d);
      return p;
    });
  }
  const baseC = col(o.color);
  const colors = [];
  const vertsOut = [];
  for (let i = 0; i < nV; i++) {
    let cc = baseC.clone();
    if (o.post) { const r = o.post(S[i], srcPos[i]); if (r) cc = col(r); }
    if (o.hemBand && fld[i] > -o.hemBand) cc.multiplyScalar(o.hemDark);
    if (o.grain) { const h = Math.sin(srcPos[i].x * 12.9898 + srcPos[i].y * 78.233 + srcPos[i].z * 37.719) * 43758.5453; cc.multiplyScalar(1 - o.grain + 2 * o.grain * (h - Math.floor(h))); }
    vertsOut.push({ pos: [S[i].x, S[i].y, S[i].z], w: wts[i] });
    colors.push(cc);
  }
  // hem rim: from the outer boundary down to the skin
  const tri = out.slice();
  const inner = new Map();
  const innerOf = (u) => {
    if (!inner.has(u)) {
      const p = base[u].clone().addScaledVector(nrm[u], o.rimInset ?? 0.12);
      inner.set(u, vertsOut.length);
      vertsOut.push({ pos: [p.x, p.y, p.z], w: wts[u] });
      colors.push(colors[u].clone().multiplyScalar(0.7));
    }
    return inner.get(u);
  };
  for (const [u, v] of bEdges) {
    const iu = innerOf(u), iv = innerOf(v);
    tri.push([v, u, iu], [v, iu, iv]);
  }
  // muscle masks interpolated from the body vertices
  const masks = {};
  for (const [key, mk] of Object.entries(ctx.masks)) {
    const arr = new Float32Array(vertsOut.length);
    verts.forEach((vt, i) => { let s = 0; for (const [j, l] of vt.src) s += l * mk[j]; arr[i] = s; });
    for (const [u, id] of inner) arr[id] = arr[u];
    masks[key] = arr;
  }
  return { name: o.name, set: makeSet(vertsOut), index: tri.flat(), colors: packColors(colors), masks, material: o.name };
}

function packColors(list) {
  const a = new Float32Array(list.length * 3);
  list.forEach((c, i) => a.set([c.r, c.g, c.b], 3 * i));
  return a;
}

// ---------- hair: scalp region of the head (short haircut) ----------
function hairField(rig, headness) {
  const P = rig.rest;
  const cx = 4.6;
  const F = new Float32Array(rig.n);
  for (let v = 0; v < rig.n; v++) {
    if (headness[v] < 0.5) { F[v] = 1; continue; }
    const x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2];
    const phi = Math.atan2(Math.abs(z), x - cx); // 0 front .. PI back
    let hy = 58.95 + 4.9 * Math.cos(phi) - 0.55 * Math.cos(2 * phi);
    hy -= 2.6 * Math.exp(-(((phi - 1.2) / 0.22) ** 2)); // sideburn in front of the ear
    hy += 0.9 * Math.exp(-(((phi - 0.72) / 0.22) ** 2)); // temples
    F[v] = hy - y;
  }
  return F;
}

// ---------- sneaker: lofted upper + sole, fitted to the foot, rigid on the foot bone (front part on the toes) ----------
function shoePart(rig, sd, legness, footMin, ankY) {
  const P = rig.rest, n = rig.n;
  const pts = [];
  for (let v = 0; v < n; v++) {
    if (legness[v] > 0.5 && P[3 * v + 1] < ankY - 1.0 && (P[3 * v + 2] >= 0) === (sd === 'R')) pts.push([P[3 * v], P[3 * v + 1], P[3 * v + 2]]);
  }
  let x0 = 1e9, x1 = -1e9;
  for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  x0 -= 0.7; x1 += 1.2;
  const NS = 34;
  const prof = [];
  for (let i = 0; i <= NS; i++) {
    const x = x0 + ((x1 - x0) * i) / NS;
    let zl = 1e9, zh = -1e9, yt = -1e9;
    for (const p of pts) if (Math.abs(p[0] - x) < 1.1) { zl = Math.min(zl, p[2]); zh = Math.max(zh, p[2]); yt = Math.max(yt, p[1]); }
    prof.push({ x, zl, zh, yt });
  }
  // fill ends, smooth
  for (let i = 0; i <= NS; i++) if (prof[i].zl > 1e8) { const j = i < NS / 2 ? prof.findIndex((q) => q.zl < 1e8) : NS - [...prof].reverse().findIndex((q) => q.zl < 1e8); Object.assign(prof[i], { zl: prof[j].zl, zh: prof[j].zh, yt: prof[j].yt }); }
  for (let it = 0; it < 3; it++) for (let i = 1; i < NS; i++) for (const k of ['zl', 'zh', 'yt']) prof[i][k] = (prof[i - 1][k] + 2 * prof[i][k] + prof[i + 1][k]) / 4;
  const bone = rig.idx['foot.' + sd], toe = rig.idx['toe3-1.' + sd];
  const xBall = rig.head('toe3-1.' + sd).x - 0.6;
  const verts = [], colors = [], index = [];
  const upperC = col(COLORS.shoe), soleC = col(COLORS.sole), outC = col('#8d939e'), tongueC = col('#3b4252'), heelC = col('#b9bfca');
  const weight = (x) => { const t = sstep(xBall - 2.2, xBall + 1.8, x); return new Map([[bone, 1 - t], [toe, t]]); };
  const NR = 28;
  const yb = footMin + 0.15;
  // superellipse ring helper
  const ring = (i, cz, hw, cy, hh, e, colorFn) => {
    for (let r = 0; r < NR; r++) {
      const th = (2 * Math.PI * r) / NR;
      const c = Math.cos(th), sn = Math.sin(th);
      const z = cz + hw * Math.sign(c) * Math.abs(c) ** (2 / e);
      const y = cy + hh * Math.sign(sn) * Math.abs(sn) ** (2 / e);
      verts.push({ pos: [prof[i].x, y, z], w: weight(prof[i].x) });
      colors.push(colorFn(y, sn, c));
    }
  };
  const loft = (base, rings) => {
    for (let i = 0; i < rings - 1; i++) for (let r = 0; r < NR; r++) {
      const a = base + i * NR + r, b = base + i * NR + ((r + 1) % NR), c2 = a + NR, d = b + NR;
      index.push(a, c2, b, b, c2, d);
    }
  };
  const cap = (base, ring0, outward) => {
    // close an end ring with a centre vertex
    const cIdx = verts.length;
    let cx = 0, cy = 0, cz = 0;
    for (let r = 0; r < NR; r++) { const p = verts[ring0 + r].pos; cx += p[0]; cy += p[1]; cz += p[2]; }
    verts.push({ pos: [cx / NR + outward, cy / NR, cz / NR], w: verts[ring0].w });
    colors.push(colors[ring0]);
    for (let r = 0; r < NR; r++) { const a = ring0 + r, b = ring0 + ((r + 1) % NR); if (outward < 0) index.push(cIdx, a, b); else index.push(cIdx, b, a); }
    void base;
  };
  // upper
  const u0 = verts.length;
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, q = prof[i];
    const e2 = s < 0.5 ? 6 : 12;
    const end = Math.max(0.22, Math.sqrt(Math.max(0, 1 - Math.abs(2 * s - 1) ** e2)));
    const hw = ((q.zh - q.zl) / 2 + 0.55) * end;
    const toeBox = 1 - sstep(0.78, 1.0, s) * 0.25;
    const top = Math.min(q.yt + 0.75, ankY - 0.9) * toeBox + (1 - toeBox) * (yb + 2.4);
    const hh = Math.max(0.6, (top - yb) / 2) * (0.55 + 0.45 * end);
    const laceZone = s > 0.36 && s < 0.66;
    ring(i, (q.zl + q.zh) / 2, hw, yb + hh, hh, 3.2, (y, sn, c) => {
      if (laceZone && sn > 0.9 && Math.abs(c) < 0.3) return tongueC;
      if (s < 0.1 && sn > -0.2) return heelC;
      return upperC;
    });
  }
  loft(u0, NS + 1);
  cap(u0, u0, -0.3); cap(u0, u0 + NS * NR, 0.3);
  // sole (wider, flat bottom)
  const s0 = verts.length;
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, q = prof[i];
    const end = Math.max(0.24, Math.sqrt(Math.max(0, 1 - Math.abs(2 * s - 1) ** (s < 0.5 ? 6 : 12))));
    const hw = ((q.zh - q.zl) / 2 + 1.0) * end;
    const yTop = yb + 0.55, yBot = footMin - 1.8 + 0.02 * 0;
    ring(i, (q.zl + q.zh) / 2, hw, (yTop + yBot) / 2, (yTop - yBot) / 2, 5, (y) => (y < yBot + 0.45 ? outC : soleC));
  }
  loft(s0, NS + 1);
  cap(s0, s0, -0.6); cap(s0, s0 + NS * NR, 0.6);
  return { name: 'shoe' + sd, set: makeSet(verts), index, colors: packColors(colors), material: 'shoe' };
}

// ---------- eyes (spheres following the head bone) ----------
function eyeParts(rig) {
  const parts = [];
  for (const s of ['R', 'L']) {
    const b = rig.b('eye.' + s);
    const c = b.head, look = b.tail.clone().sub(b.head).normalize();
    const r = 1.25;
    const g = new THREE.SphereGeometry(r, 28, 20);
    // rotate so +Y of the sphere points along the gaze
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), look));
    const pa = g.attributes.position;
    const verts = [], colors = [];
    const head = rig.idx.head;
    const sc = col(COLORS.sclera), ir = col(COLORS.iris), pu = col('#120c0a');
    for (let i = 0; i < pa.count; i++) {
      const p = new V3(pa.getX(i), pa.getY(i), pa.getZ(i));
      const d = p.clone().normalize().dot(look);
      const cc = d > 0.975 ? pu : d > 0.885 ? ir : sc;
      verts.push({ pos: [p.x + c.x, p.y + c.y, p.z + c.z], w: new Map([[head, 1]]) });
      colors.push(cc);
    }
    parts.push({ name: 'eye' + s, set: makeSet(verts), index: Array.from(g.index.array), colors: packColors(colors), material: 'eye' });
  }
  return parts;
}

// ---------- muscle masks ----------
function muscleMasks(rig, P, N, armness, legness, headness, L) {
  const n = rig.n, out = {};
  const mk = (fn) => { const a = new Float32Array(n); for (let v = 0; v < n; v++) a[v] = fn(v); return a; };
  const p = (v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
  const nx = (v) => N[3 * v], nz = (v) => N[3 * v + 2];
  const band = (x, a, b, f = 0.8) => sstep(a - f, a + f, x) * (1 - sstep(b - f, b + f, x));
  const torso = (v) => (1 - armness[v]) * (1 - legness[v]) * (1 - headness[v]);
  const R = rig.head('upperarm01.R'), Ll = rig.head('upperarm01.L');
  // torso muscles as ellipsoids on the surface (rest pose), mirrored left/right
  const ell = (cx, cy, cz, rx, ry, rz, mirror = true) => mk((v) => {
    const [x, y, z] = p(v);
    const zz = mirror ? Math.abs(z) : z;
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry, (zz - cz) / rz);
    return (1 - sstep(0.86, 1.0, d)) * (1 - headness[v]);
  });
  const maxOf = (...a) => { const o = new Float32Array(n); for (let v = 0; v < n; v++) o[v] = Math.max(...a.map((m) => m[v])); return o; };
  out.chest = ell(11, 33.5, 6.6, 5.5, 6.2, 7.2);
  out.abs = ell(10.5, 18.5, 0, 4.5, 9.5, 5.6, false);
  // capsule mask (segment a-b, radius r), mirrored
  const caps = (a, b, r) => mk((v) => {
    const q = p(v); q[2] = Math.abs(q[2]);
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], aq = [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
    const t = Math.max(0, Math.min(1, (ab[0] * aq[0] + ab[1] * aq[1] + ab[2] * aq[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
    const d = Math.hypot(aq[0] - ab[0] * t, aq[1] - ab[1] * t, aq[2] - ab[2] * t);
    return (1 - sstep(r * 0.86, r * 1.0, d)) * (1 - headness[v]) * (1 - armness[v]);
  });
  out.lats = caps([-4.5, 31, 12.5], [-5.5, 16, 6.5], 5.2);
  out.midback = caps([-6.8, 38, 4], [-6.8, 28, 3], 5);
  out.traps = maxOf(ell(-3.5, 43.5, 0, 5.5, 5, 12.5, false), ell(-6, 37, 0, 3.5, 6, 4.5, false));
  out.lowback = ell(-4.6, 14, 0, 4, 7.2, 6.2, false);
  out.glutes = ell(-6.4, -2, 6, 5, 8, 7.2);
  out.abductors = ell(0, 3, 13.2, 6.5, 6.5, 3.6);
  out.delts = mk((v) => { const [x, y, z] = p(v); const c = z >= 0 ? R : Ll; const d = Math.hypot(x - c.x - 0.5, y - c.y - 1.5, z - c.z - Math.sign(z) * 2.4); return (1 - sstep(6.3, 7.3, d)) * (1 - headness[v]); });
  const armSeg = (v, s, which) => {
    const [x, y, z] = p(v); const sd = z >= 0 ? 'R' : 'L';
    const pr = (x - L.sh[sd].x) * L.uaDir[sd].x + (y - L.sh[sd].y) * L.uaDir[sd].y + (z - L.sh[sd].z) * L.uaDir[sd].z;
    return which === 'ua' ? band(pr, 6, 18.5, 1.8) : band(pr, 22.5, 34, 2);
  };
  const front = (v, sd) => {
    // biceps side of the upper arm = where the forearm folds (rest elbow is slightly bent forwards)
    const fa = rig.head('wrist.' + sd).sub(rig.head('lowerarm01.' + sd)).normalize();
    const ua = L.uaDir[sd];
    const f = fa.clone().sub(ua.clone().multiplyScalar(fa.dot(ua))).normalize();
    return N[3 * v] * f.x + N[3 * v + 1] * f.y + N[3 * v + 2] * f.z;
  };
  out.biceps = mk((v) => { const sd = P[3 * v + 2] >= 0 ? 'R' : 'L'; return armness[v] * armSeg(v, sd, 'ua') * sstep(0.12, 0.32, front(v, sd)); });
  out.triceps = mk((v) => { const sd = P[3 * v + 2] >= 0 ? 'R' : 'L'; return armness[v] * armSeg(v, sd, 'ua') * sstep(-0.12, -0.32, front(v, sd)); });
  const elbowJ = { R: rig.head('lowerarm01.R'), L: rig.head('lowerarm01.L') };
  const faDir = { R: rig.head('wrist.R').sub(elbowJ.R).normalize(), L: rig.head('wrist.L').sub(elbowJ.L).normalize() };
  out.forearm = mk((v) => {
    const [x, y, z] = p(v); const sd = z >= 0 ? 'R' : 'L';
    const pr = (x - elbowJ[sd].x) * faDir[sd].x + (y - elbowJ[sd].y) * faDir[sd].y + (z - elbowJ[sd].z) * faDir[sd].z;
    return armness[v] * band(pr, 0.5, 14, 1.8);
  });
  const legSeg = (v, a, b) => {
    const [x, y, z] = p(v); const sd = z >= 0 ? 'R' : 'L';
    const pr = (x - L.hipJ[sd].x) * L.thDir[sd].x + (y - L.hipJ[sd].y) * L.thDir[sd].y + (z - L.hipJ[sd].z) * L.thDir[sd].z;
    return band(pr, a, b, 2);
  };
  out.quads = mk((v) => legness[v] * legSeg(v, 6, 33) * sstep(0.05, 0.28, nx(v)));
  out.hams = mk((v) => legness[v] * legSeg(v, 6, 33) * sstep(-0.05, -0.28, nx(v)));
  out.adductors = mk((v) => { const z = P[3 * v + 2]; return legness[v] * legSeg(v, 3, 22) * sstep(0.3, 0.7, -Math.sign(z) * nz(v)); });
  out.calves = mk((v) => legness[v] * legSeg(v, 39, 55) * sstep(0.0, -0.25, nx(v)));
  return out;
}
