// Builds the athlete model from MakeHuman CC0 data (base mesh + shape targets + default skeleton/weights).
// Input files are read as plain data from dl/* (downloaded by baixar-makehuman.mjs; only parsed, never executed).
// Output: build/model.json (world frame: X = forward, Y = up, Z = character's right; engine units).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DL = path.join(HERE, 'dl');
const OUT = path.join(HERE, 'build');
fs.mkdirSync(OUT, { recursive: true });

// ---- body recipe (MakeHuman macro modifiers, computed by hand) ----
const MUSCLE = 0.92, WEIGHT = 0.42, PROP = 0.7;
const SOLE = 1.8; // shoe sole thickness (engine units)
const mMin = Math.max(0, 1 - 2 * MUSCLE), mAvg = 1 - Math.abs(2 * MUSCLE - 1), mMax = Math.max(0, 2 * MUSCLE - 1);
const wMin = Math.max(0, 1 - 2 * WEIGHT), wAvg = 1 - Math.abs(2 * WEIGHT - 1);
const RACE = { caucasian: 0.5, african: 0.15, asian: 0.35 };
const TARGETS = [
  ['caucasian-male-young', RACE.caucasian],
  ['african-male-young', RACE.african],
  ['asian-male-young', RACE.asian],
  ['universal-male-young-averagemuscle-minweight', mAvg * wMin],
  ['universal-male-young-maxmuscle-averageweight', mMax * wAvg],
  ['universal-male-young-maxmuscle-minweight', mMax * wMin],
  ['male-young-averagemuscle-averageweight-idealproportions', PROP * mAvg * wAvg],
  ['male-young-averagemuscle-minweight-idealproportions', PROP * mAvg * wMin],
  ['male-young-maxmuscle-averageweight-idealproportions', PROP * mMax * wAvg],
  ['male-young-maxmuscle-minweight-idealproportions', PROP * mMax * wMin],
  ['torso-vshape-incr', 0.35],
  ['torso-muscle-pectoral-incr', 0.3],
  ['torso-muscle-dorsi-incr', 0.3],
  ['measure-waist-circ-decr', 0.25],
  ['measure-shoulder-dist-incr', 0.2],
  ['measure-neck-circ-incr', 0.3],
  ...['l', 'r'].flatMap((sd) => [
    [`${sd}-upperarm-muscle-incr`, 0.55], [`${sd}-upperarm-shoulder-muscle-incr`, 0.45], [`${sd}-lowerarm-muscle-incr`, 0.45],
    [`${sd}-upperleg-muscle-incr`, 0.3], [`${sd}-lowerleg-muscle-incr`, 0.35],
  ]),
];
void mMin;

// ---- OBJ ----
const obj = fs.readFileSync(path.join(DL, 'mh-base-obj', 'base.obj'), 'utf8').split(/\r?\n/);
const V = [];
const faces = {}; // group -> [[i,i,i,(i)]]
let grp = null;
for (const ln of obj) {
  if (ln.startsWith('v ')) { const p = ln.split(/\s+/); V.push([+p[1], +p[2], +p[3]]); }
  else if (ln.startsWith('g ')) grp = ln.slice(2).trim();
  else if (ln.startsWith('f ')) {
    const idx = ln.split(/\s+/).slice(1).filter(Boolean).map((t) => parseInt(t.split('/')[0], 10) - 1);
    (faces[grp] ||= []).push(idx);
  }
}
console.log('verts', V.length, 'groups', Object.keys(faces).length);

// ---- targets ----
for (const [name, w] of TARGETS) {
  if (!w) continue;
  const f = path.join(DL, 'mh-t-' + name, name + '.target');
  const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
  let n = 0;
  for (const ln of lines) {
    if (!ln || ln[0] === '#') continue;
    const p = ln.trim().split(/\s+/);
    if (p.length < 4) continue;
    const i = +p[0];
    V[i][0] += w * +p[1]; V[i][1] += w * +p[2]; V[i][2] += w * +p[3];
    n++;
  }
  console.log('target', name, w.toFixed(3), n);
}

// ---- skeleton ----
const skel = JSON.parse(fs.readFileSync(path.join(DL, 'mh-skel', 'default.mhskel'), 'utf8'));
const jointPos = {};
for (const [jn, list] of Object.entries(skel.joints)) {
  const s = [0, 0, 0];
  for (const i of list) { s[0] += V[i][0]; s[1] += V[i][1]; s[2] += V[i][2]; }
  jointPos[jn] = s.map((x) => x / list.length);
}
// MakeHuman -> world: X = z_mh (forward), Y = y_mh (up), Z = -x_mh (character's right)
const toW = (p) => [p[2], p[1], -p[0]];
const boneNames = Object.keys(skel.bones);
// order parents first
const order = [];
const seen = new Set();
const visit = (b) => { if (seen.has(b)) return; const par = skel.bones[b].parent; if (par) visit(par); seen.add(b); order.push(b); };
boneNames.forEach(visit);
const bIndex = Object.fromEntries(order.map((b, i) => [b, i]));

// ---- weights ----
const W = JSON.parse(fs.readFileSync(path.join(DL, 'mh-weights', 'default_weights.mhw'), 'utf8')).weights;
const vw = V.map(() => []);
for (const [b, list] of Object.entries(W)) {
  const bi = bIndex[b];
  if (bi == null) continue;
  for (const [v, w] of list) vw[v].push([bi, w]);
}

// ---- keep groups ----
const KEEP = ['body', 'helper-tights', 'helper-hair', 'helper-l-eye', 'helper-r-eye'];
const used = new Map();
const outV = [], outW = [];
const outGroups = {};
for (const g of KEEP) {
  const list = faces[g];
  const fl = [];
  for (const f of list) {
    fl.push(f.map((i) => {
      if (!used.has(i)) { used.set(i, outV.length); outV.push(i); }
      return used.get(i);
    }));
  }
  outGroups[g] = fl;
}

// scale: decimetres -> engine units. Engine leg (hip joint -> ankle) = 75 units.
// The app draws the sole 4.5 below its ankle point and its leg (hip->ankle) is 75 long: hip -> sole = 79.5.
const hipL = jointPos['upperleg01.L____head'], kneeL = jointPos['lowerleg01.L____head'], ankL = jointPos['foot.L____head'];
const dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const legDm = dd(hipL, kneeL) + dd(kneeL, ankL);
let footMin = 1e9;
for (const f of faces.body) for (const i of f) footMin = Math.min(footMin, V[i][1]);
const ankleHdm = ankL[1] - footMin;
const SCALE = (79.5 - SOLE) / (legDm + ankleHdm);
const tw = (p) => toW(p).map((x) => +(x * SCALE).toFixed(4));
// put the origin between the hip joints
const hipR = jointPos['upperleg01.R____head'];
const origin = tw([(hipL[0] + hipR[0]) / 2, (hipL[1] + hipR[1]) / 2, (hipL[2] + hipR[2]) / 2]);
const tw0 = (p) => { const q = tw(p); return [+(q[0] - origin[0]).toFixed(4), +(q[1] - origin[1]).toFixed(4), +(q[2] - origin[2]).toFixed(4)]; };

const bones = order.map((b) => {
  const B = skel.bones[b];
  return {
    name: b, parent: B.parent ? bIndex[B.parent] : -1,
    head: tw0(jointPos[B.head]), tail: tw0(jointPos[B.tail]),
    plane: (skel.planes[B.rotation_plane] || []).map((j) => tw0(jointPos[j])),
  };
});

const pos = [], skinI = [], skinW = [];
for (const vi of outV) {
  pos.push(...tw0(V[vi]));
  const l = vw[vi].sort((a, b) => b[1] - a[1]);
  const s = l.reduce((a, x) => a + x[1], 0) || 1;
  skinI.push(l.map((x) => x[0]));
  skinW.push(l.map((x) => +(x[1] / s).toFixed(4)));
}
const model = { scale: SCALE, sole: SOLE, ankleHeight: +(ankleHdm * SCALE + SOLE).toFixed(3), bones, pos, skinI, skinW, groups: outGroups, srcIndex: outV };
fs.writeFileSync(path.join(OUT, 'model.json'), JSON.stringify(model));

// report key measures (engine units)
const J = (n) => tw0(jointPos[n]);
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(1);
let ymin = 1e9, ymax = -1e9;
for (const f of outGroups.body) for (const i of f) { ymin = Math.min(ymin, pos[3 * i + 1]); ymax = Math.max(ymax, pos[3 * i + 1]); }
console.log('scale', SCALE.toFixed(3), 'height', (ymax - ymin).toFixed(1), 'feet y', ymin.toFixed(1));
console.log('thigh', d(J('upperleg01.R____head'), J('lowerleg01.R____head')), 'shin', d(J('lowerleg01.R____head'), J('foot.R____head')));
console.log('upperarm', d(J('upperarm01.R____head'), J('lowerarm01.R____head')), 'forearm', d(J('lowerarm01.R____head'), J('wrist.R____head')), 'hand', d(J('wrist.R____head'), J('finger3-3.R____tail')));
console.log('shoulderR', J('upperarm01.R____head'), 'neck', J('neck01____head'), 'head', J('head____head'), J('head____tail'));
console.log('ankle', J('foot.R____head'), 'toe', J('foot.R____tail'), J('toe3-1.R____head'));
console.log('wrist', J('wrist.R____head'), 'elbow', J('lowerarm01.R____head'));
console.log('bones', bones.length, 'verts', outV.length, 'faces', Object.fromEntries(Object.entries(outGroups).map(([k, v]) => [k, v.length])));
