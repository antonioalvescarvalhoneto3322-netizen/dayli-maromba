// Página de renderização: carrega modelo, motor 2D e catálogo; o driver (render.mjs) chama window.renderSet.
import * as THREE from 'three';
import { Rig, V3 } from './rig.js';
import { Studio } from './studio.js';
import { Retarget, E, Y0 } from './retarget.js';
import { hintsFor, tplFor } from './templates/index.js';
import { buildOutfit, COLORS } from './outfit.js';
import { buildProps } from './props.js';

let rig, studio, rt, outfit, mats, torsoIdx;
const SIZE = 360;

export async function boot() {
  const model = await (await fetch('/build/model.json')).json();
  rig = new Rig(model);
  rt = new Retarget(rig);
  outfit = buildOutfit(rig);
  studio = new Studio(SIZE, 2);
  window.BG_OUT = studio.calibrate();
  mats = makeMaterials();
  window.CAT = await (await fetch('/build/catalog.json')).json();
  // vértices do tronco/cabeça (para o apoio em banco/chão)
  const torsoB = rig.bones.map((b) => /^(root|spine|pelvis|neck|head|clavicle|breast|special0[13]|jaw)/.test(b.name));
  torsoIdx = [];
  for (const f of rig.model.groups.body) for (const i of f) {
    let w = 0;
    for (let k = rig.wOff[i]; k < rig.wOff[i + 1]; k++) if (torsoB[rig.wIdx[k]]) w += rig.wVal[k];
    if (w > 0.6) torsoIdx.push(i);
  }
  torsoIdx = [...new Set(torsoIdx)];
  Object.assign(window, { renderSet, frameInfo, rt, rig, E });
}

function makeMaterials() {
  const fabric = (sheenColor) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.86, sheen: 0.55, sheenRoughness: 0.55, sheenColor: new THREE.Color(sheenColor), side: THREE.DoubleSide });
  return {
    body: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffcbb0'), specularIntensity: 0.6 }),
    shirt: fabric('#8fa8ff'), shorts: fabric('#5a6580'), sock: fabric('#ffffff'),
    shoe: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 0.2, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide }),
    hair: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color('#7a5a48'), side: THREE.DoubleSide }),
    eye: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
  };
}

const triIndex = (faces) => { const idx = []; for (const f of faces) { idx.push(f[0], f[1], f[2]); if (f.length === 4) idx.push(f[0], f[2], f[3]); } return idx; };
let bodyIdx;

// ---------- cor dos músculos: mistura em sRGB (principal ~50%, secundário ~35%) ----------
const toS = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const toL = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
function tinted(base, masks, prim = [], sec = []) {
  if (!prim.length && !sec.length) return base;
  const out = Float32Array.from(base);
  const P = new THREE.Color(COLORS.prim), S = new THREE.Color(COLORS.sec);
  const ps = [toS(P.r), toS(P.g), toS(P.b)], ss = [toS(S.r), toS(S.g), toS(S.b)];
  const n = base.length / 3;
  for (let v = 0; v < n; v++) {
    let wp = 0, ws = 0;
    for (const k of prim) if (masks[k]) wp = Math.max(wp, masks[k][v]);
    for (const k of sec) if (masks[k]) ws = Math.max(ws, masks[k][v]);
    if (wp < 0.002 && ws < 0.002) continue;
    ws *= 1 - wp;
    const a = 0.5 * wp, b = 0.35 * ws;
    for (let c = 0; c < 3; c++) {
      const x = toS(out[3 * v + c]);
      out[3 * v + c] = toL(x * (1 - a - b) + a * ps[c] + b * ss[c]);
    }
  }
  return out;
}

function meshOf(pos, index, colors, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function figureMeshes(prim, sec) {
  rig.computeMatrices();
  const out = [];
  const bodyPos = rig.skinSet(rig.bodySet);
  out.push(meshOf(bodyPos, bodyIdx ||= triIndex(rig.model.groups.body), tinted(outfit.bodyBase, outfit.masks, prim, sec), mats.body));
  for (const part of outfit.parts) {
    const pos = rig.skinSet(part.set);
    out.push(meshOf(pos, part.index, part.masks ? tinted(part.colors, part.masks, prim, sec) : part.colors, mats[part.material]));
  }
  out.bodyPos = bodyPos;
  return out;
}

// ---------- apoio: o tronco deitado/sentado encosta no banco, no assento ou no chão ----------
function supports(info, h) {
  const list = [{ kind: 'floor', top: h.mat ? 0.8 : 0 }];
  if (info.front) return list;
  for (const pr of (info.tpl.props || [])) {
    if (pr.r) {
      const [x, y, w, hh] = pr.r;
      if (w >= hh || (w >= 15 && hh >= 15)) list.push({ kind: 'rect', x0: x - 100, x1: x + w - 100, top: Y0 - y, zh: 17 });
    } else if (pr.l && pr.c !== 'metal' && (pr.w || 4) >= 6) {
      const [x1, y1, x2, y2] = pr.l;
      list.push({ kind: 'line', a: new V3(x1 - 100, Y0 - y1, 0), b: new V3(x2 - 100, Y0 - y2, 0), r: (pr.w || 6) / 2, zh: 14 });
    }
  }
  return list;
}
function supportGap(pos, info, h) {
  let best = null;
  for (const S of supports(info, h)) {
    let g = Infinity, nY = 1;
    if (S.kind === 'line') {
      const d = S.b.clone().sub(S.a), L2 = d.lengthSq();
      const n = new V3(-d.y, d.x, 0).normalize(); if (n.y < 0) n.negate();
      nY = n.y;
      if (nY < 0.35) continue;
      for (const i of torsoIdx) {
        const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2];
        if (Math.abs(z) > S.zh) continue;
        const t = ((x - S.a.x) * d.x + (y - S.a.y) * d.y) / L2;
        if (t < 0 || t > 1) continue;
        const dist = (x - S.a.x) * n.x + (y - S.a.y) * n.y - S.r;
        if (dist > -6) g = Math.min(g, dist);
      }
    } else {
      for (const i of torsoIdx) {
        const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2];
        if (S.kind === 'rect' && (x < S.x0 || x > S.x1 || Math.abs(z) > S.zh)) continue;
        const d = y - S.top;
        if (d > -6) g = Math.min(g, d);
      }
    }
    if (g === Infinity) continue;
    const dy = g / nY;
    if (dy > -3.5 && dy < 7.5 && (best == null || Math.abs(dy) < Math.abs(best))) best = dy;
  }
  return best;
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** pose do exercício em k (com correção de apoio) */
function poseFrame(ex, k) {
  const tpl = tplFor(ex);
  const h = hintsFor(tpl, ex, E.TPL);
  let info = rt.pose(tpl, k, h);
  if (h.support !== false && !info.tpl.noFloor && !(info.p.anchor && h.support !== true)) {
    const gap = supportGap(rig.skin(), info, h);
    if (gap != null && Math.abs(gap) > 0.25) {
      const w = gap > 0 ? sstep(7.5, 4.5, gap) : 1;
      info = rt.pose(tpl, k, h, { dy: -gap * w });
    }
  }
  return { info, h, tpl };
}

// ---------- câmera fixa por exercício (enquadra todos os quadros) ----------
const camPlans = new Map();
function planCamera(ex) {
  if (camPlans.has(ex.id)) return camPlans.get(ex.id);
  const tplName = tplFor(ex);
  const T = E.TPL[tplName];
  const ks = T.at ? Array.from({ length: 12 }, (_, i) => i / 12) : [0, 0.25, 0.5, 0.75, 1];
  const pts = [];
  let h;
  for (const k of ks) {
    const r = poseFrame(ex, k);
    h = r.h;
    const pos = rig.skin();
    for (let i = 0; i < pos.length; i += 24) pts.push(new V3(pos[i], pos[i + 1], pos[i + 2]));
    const props = buildProps(tplName, h, r.info, ex, k);
    props.updateMatrixWorld(true);
    props.traverse((o) => {
      if (o.isMesh && !o.userData.noFrame) {
        const b = new THREE.Box3().setFromObject(o);
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new V3(x, y, z));
      }
    });
  }
  const cam = Object.assign({ yaw: 34, pitch: 9, fill: 0.86 }, h.cam);
  studio.framePoints(pts, cam.yaw, cam.pitch, cam.fill);
  const plan = { pos: studio.camera.position.clone(), target: studio.viewTarget.clone(), yaw: cam.yaw };
  camPlans.set(ex.id, plan);
  return plan;
}

// ---------- cronômetro dos isométricos (igual ao 2D: canto superior direito) ----------
function holdRing(ctx, size, p) {
  const s = size / 200, cx = 179 * s, cy = 23 * s, r = 11 * s, lw = 3.4 * s;
  ctx.lineCap = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = '#C6CCD7';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - r - 5.5 * s); ctx.lineTo(cx, cy - r - 2.5 * s); ctx.stroke();
  p = Math.max(0, Math.min(1, p));
  if (p > 0.005) {
    ctx.strokeStyle = '#E0303A';
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
  }
}

function setupFrame(ex, k) {
  const plan = planCamera(ex);
  const { info, h, tpl } = poseFrame(ex, k);
  const meshes = figureMeshes(ex.pk || [], ex.sk || []);
  const props = buildProps(tpl, h, info, ex, k);
  studio.setContent([...meshes, props]);
  studio.camera.position.copy(plan.pos);
  studio.camera.lookAt(plan.target);
  studio.camera.updateMatrixWorld();
  studio.viewTarget = plan.target.clone();
  studio._placeLights(plan.target, plan.yaw);
  return info;
}

/** renderiza uma lista de quadros [{k, hold}] de um exercício; devolve data URLs (png ou webp) */
async function renderSet(id, frames, { fmt = 'image/png', q = 0.92 } = {}) {
  const ex = window.CAT.find((e) => e.id === id);
  if (!ex) throw new Error('exercício desconhecido: ' + id);
  const out = [];
  let lastK = null;
  for (const f of frames) {
    if (f.k !== lastK) { setupFrame(ex, f.k); studio.renderToCanvas(); lastK = f.k; }
    out.push(studio.encode(SIZE, fmt, q, f.hold == null ? null : (ctx, sz) => holdRing(ctx, sz, f.hold)));
  }
  return out;
}

/** diagnóstico: posições de mãos/pés de um quadro */
function frameInfo(id, k) {
  const ex = window.CAT.find((e) => e.id === id);
  const { info } = poseFrame(ex, k);
  const r = (v) => v && [+v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)];
  return { hands: Object.fromEntries(Object.entries(info.hands).map(([s, x]) => [s, r(x.grip)])), feet: Object.fromEntries(Object.entries(info.feet).map(([s, x]) => [s, r(x.ankle)])), hip: r(info.hip) };
}
