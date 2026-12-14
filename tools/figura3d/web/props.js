// Equipamentos 3D: (1) props 2D do template extrudados automaticamente (bancos, colunas, apoios),
// (2) extras do motor (rolos, prato do leg press, ombreiras, barra da puxada, cavalinho),
// (3) equipamento pelo código do catálogo (bb, ez, db, cb, mc, sm, bd, mb, pl, gr, bp, bt, cd),
// (4) modelos próprios onde importa (esteira, bike, escada, leg press, hack, smith, polias, máquinas articuladas).
// Coordenadas do motor 2D -> mundo: X = x - 100, Y = 178.5 - y (vista lateral); na frontal, x da tela -> -Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { E, Y0 } from './retarget.js';

const V3 = THREE.Vector3;
const mat = (o) => new THREE.MeshPhysicalMaterial(o);
export const M = {
  frame: mat({ color: '#3a414f', metalness: 0.55, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
  frameLight: mat({ color: '#c9ced8', metalness: 0.2, roughness: 0.45 }),
  chrome: mat({ color: '#d5d9e0', metalness: 0.95, roughness: 0.22 }),
  pad: mat({ color: '#2b2f39', roughness: 0.62, sheen: 0.3, sheenColor: new THREE.Color('#6b7385') }),
  plate: mat({ color: '#23262d', roughness: 0.55, metalness: 0.1 }),
  plateRim: mat({ color: '#41464f', roughness: 0.5, metalness: 0.2 }),
  belt: mat({ color: '#2a2e36', roughness: 0.85 }),
  beltMark: mat({ color: '#3a3f49', roughness: 0.85 }),
  screen: mat({ color: '#1e2a44', roughness: 0.15, clearcoat: 1, emissive: new THREE.Color('#1c3a7a'), emissiveIntensity: 0.35 }),
  grip: mat({ color: '#1d1f24', roughness: 0.75 }),
  mat: mat({ color: '#3f8f80', roughness: 0.8, sheen: 0.3, sheenColor: new THREE.Color('#9fe0d0') }),
  band: mat({ color: '#12a26a', roughness: 0.55 }),
  box: mat({ color: '#b9c0cc', roughness: 0.6 }),
  wall: mat({ color: '#dde2ea', roughness: 0.9 }),
  pack: mat({ color: '#e0a03a', roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color('#ffd28a') }),
  bottle: mat({ color: '#5aa8ea', roughness: 0.15, transmission: 0.3, transparent: true, opacity: 0.85, clearcoat: 1 }),
  cap: mat({ color: '#2b3245', roughness: 0.5 }),
  cable: mat({ color: '#2b2f36', roughness: 0.5, metalness: 0.3 }),
};

export function mesh(g, m) { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; }
export function box(w, h, d, m, r = 0.8) { return mesh(new RoundedBoxGeometry(Math.max(w, 0.1), Math.max(h, 0.1), Math.max(d, 0.1), 3, Math.max(0.01, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), m); }
export function rod(a, b, r, m, seg = 20) {
  const d = b.clone().sub(a), L = Math.max(d.length(), 0.01);
  const o = mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  return o;
}
/** caixa entre dois pontos; s = espessura no plano, sz = profundidade (ao longo de `up`) */
export function beam(a, b, s, m, sz = s, up = new V3(0, 0, 1)) {
  const d = b.clone().sub(a), L = Math.max(d.length(), 0.01);
  const o = box(s, L, sz, m, Math.min(0.9, s / 3, sz / 3));
  o.position.copy(a).addScaledVector(d, 0.5);
  const y = d.normalize();
  let z = up.clone().sub(y.clone().multiplyScalar(up.dot(y)));
  if (z.lengthSq() < 1e-6) z = new V3(1, 0, 0).sub(y.clone().multiplyScalar(y.x));
  z.normalize();
  const x = new V3().crossVectors(y, z);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return o;
}
export function plateAt(c, axis, r, t, m = M.plate) {
  const o = new THREE.Group();
  const p = mesh(new THREE.CylinderGeometry(r, r, t, 48), m);
  const rim = mesh(new THREE.TorusGeometry(r - t * 0.15, t * 0.32, 10, 48), M.plateRim);
  rim.rotation.x = Math.PI / 2;
  p.add(rim);
  o.add(p);
  o.position.copy(c);
  o.quaternion.setFromUnitVectors(new V3(0, 1, 0), axis.clone().normalize());
  return o;
}
const W2 = (x, y, front, d = 0) => (front ? new V3(d, Y0 - y, -(x - 100)) : new V3(x - 100, Y0 - y, d));

// ---------------------------------------------------------------- entry
export function buildProps(name, h, info, ex, k) {
  const G = new THREE.Group();
  const tpl = info.tpl, front = info.front;
  const gear = h.gear || ex.gear;
  const ctx = { name, h, info, ex, k, tpl, front, gear };
  if (h.props3d) G.add(h.props3d(ctx));
  if (!h.noGenericProps) G.add(generic2d(tpl, front, h, gear));
  G.add(extras(ctx));
  G.add(gearProps(ctx));
  if (h.mat) G.add(exerciseMat(h.mat));
  return G;
}

// ---------------------------------------------------------------- generic 2D -> 3D
function isTower(pr) { return pr.r && pr.r[3] >= 140 && pr.r[2] <= 10; }
function generic2d(tpl, front, h, gear) {
  const G = new THREE.Group();
  (tpl.props || []).forEach((pr, i) => {
    if (h.skipProps && h.skipProps.includes(i)) return;
    const depthOver = h.propDepth && h.propDepth[i];
    if (pr.r) {
      if (isTower(pr) && !depthOver) { G.add(tower(pr.r[0] + pr.r[2] / 2, front, gear, tpl)); return; }
      const [x, y, w, hh] = pr.r;
      let y1 = y + hh;
      if (y1 >= 174) y1 = Y0;
      const thin = Math.min(w, y1 - y) <= 6.5, bulky = w >= 15 && y1 - y >= 15;
      const depth = depthOver || (bulky ? 34 : thin ? Math.max(4.5, Math.min(w, y1 - y)) : 30);
      const m = bulky ? M.box : thin ? M.frame : pr.fill === 'pad' || pr.fill === 'pack' ? M.pad : M.pad;
      // na frontal: o que tinha transparência é encosto/máquina atrás do corpo; assentos avançam para a frente
      const fd = front ? (pr.op ? 6 : depth) : depth;
      const o = box(front ? fd : w, y1 - y, front ? w : depth, h.wallProps && h.wallProps.includes(i) ? M.wall : m, Math.min(2.2, w / 3, (y1 - y) / 3));
      const c = W2(x + w / 2, (y + y1) / 2, front, front ? (pr.op ? -13 : w > y1 - y ? 8 : 0) + (h.propX || 0) : 0);
      o.position.copy(c);
      G.add(o);
      // barra alta solta no ar (âncora de elástico): duas colunas até o chão
      if (!front && w > hh && Y0 - y1 > 120) for (const xx of [x + 2, x + w - 2]) G.add(beam(new V3(xx - 100, 0, 0), new V3(xx - 100, Y0 - y1, 0), 5, M.frame));
    } else if (pr.l) {
      const [x1, y1, x2, y2] = pr.l;
      const a = W2(x1, y1, front), b = W2(x2, y2, front);
      const w = pr.w || 4;
      if (pr.c === 'metal') G.add(rod(a, b, Math.max(0.9, w / 2.4), M.chrome));
      else if (w >= 6) G.add(beam(a, b, w, M.pad, depthOver || 28));
      else G.add(beam(a, b, w, M.frame, depthOver || w));
    } else if (pr.c) {
      const [x, y, r] = pr.c;
      const o = rod(W2(x, y, front, -10), W2(x, y, front, 10), r, M.pad, 24);
      if (front) { o.position.copy(W2(x, y, front)); }
      G.add(o);
    }
  });
  return G;
}

/** torre de polia (coluna com roldana e pilha de placas) na posição x do template */
function tower(x, front, gear, tpl) {
  const G = new THREE.Group();
  const base = W2(x, Y0, front);
  // a torre vai até a roldana mais alta perto dela
  let H = 150;
  const pulls = tpl && tpl.pull ? (Array.isArray(tpl.pull[0]) ? tpl.pull : [tpl.pull]) : [];
  for (const an of pulls) if (Math.abs(an[0] - x) < 30) H = Math.max(H, Y0 - an[1] + 6);
  const col = box(front ? 14 : 9, H, front ? 9 : 16, M.frame, 1.2);
  col.position.copy(base).add(new V3(0, H / 2, 0));
  G.add(col);
  const foot = box(front ? 26 : 22, 3, front ? 22 : 30, M.frame, 1); foot.position.copy(base).add(new V3(0, 1.5, 0)); G.add(foot);
  // pilha de placas na coluna (do lado de fora)
  for (let i = 0; i < 8; i++) {
    const p = box(front ? 12 : 7, 2.4, front ? 7 : 14, i % 2 ? M.plate : M.plateRim, 0.5);
    p.position.copy(base).add(new V3(0, 8 + i * 2.8, 0));
    G.add(p);
  }
  void gear; void tpl;
  return G;
}

// ---------------------------------------------------------------- extras do motor
function extras(ctx) {
  const { tpl, info, h, front } = ctx;
  const G = new THREE.Group();
  const fR = info.feet.R, fL = info.feet.L;
  if (tpl.pad === 'ankleBack' || tpl.pad === 'ankleFront') {
    const s = tpl.pad === 'ankleBack' ? -1 : 1;
    for (const f of h.padBoth === false ? [fR] : [fR, fL]) {
      const sh = f.ankle.clone().sub(f.knee).normalize();
      const n = new V3(-sh.y, sh.x, 0).multiplyScalar(s * (sh.x < 0 ? -1 : 1));
      // normal no plano sagital, para trás (ankleBack) ou para frente
      const perp = new V3(sh.y, -sh.x, 0); if (perp.x * s < 0 && Math.abs(perp.x) > 0.3) perp.negate();
      if (Math.abs(perp.x) <= 0.3) { if ((tpl.pad === 'ankleBack') === (perp.y > 0)) perp.negate(); }
      void n;
      const c = f.knee.clone().lerp(f.ankle, 0.86).addScaledVector(perp, 5.4);
      G.add(rod(c.clone().setZ(0).add(new V3(0, 0, -12)), c.clone().setZ(0).add(new V3(0, 0, 12)), 3.2, M.pad, 24));
      if (f === fR) {
        // braço da alavanca até o eixo (alinhado com o joelho), do lado de fora
        const piv = f.knee.clone().setZ(15);
        G.add(beam(piv, c.clone().setZ(15), 2.6, M.frame, 2.6));
        G.add(rod(piv.clone().setZ(12), piv.clone().setZ(19), 2.2, M.chrome));
      }
    }
  }
  if (tpl.pad === 'knee') {
    const kn = info.kneePad || fR.knee.clone().add(new V3(-3, 8.4, 0));
    G.add(rod(kn.clone().setZ(-15), kn.clone().setZ(15), 3.4, M.pad, 24));
    G.add(beam(kn.clone().setZ(15), new V3(kn.x, 0, 15), 3.2, M.frame, 3.2));
  }
  if (tpl.shoulderPad) {
    for (const s of ['R', 'L']) {
      const sh = info.hands[s].shoulder;
      const c = sh.clone().add(new V3(-0.5, 7.2, 0));
      const pad = box(10, 4.4, 9, M.pad, 2); pad.position.copy(c); G.add(pad);
    }
    const mid = info.shoulderMid.clone().add(new V3(-0.5, 9.8, 0));
    G.add(beam(mid.clone().setZ(-20), mid.clone().setZ(20), 2.6, M.frame, 2.6, new V3(1, 0, 0)));
    G.add(beam(mid.clone().setZ(-20), new V3(mid.x + 30, mid.y, -20), 3, M.frame));
    G.add(beam(new V3(mid.x + 30, 0, -20), new V3(mid.x + 30, mid.y + 4, -20), 5, M.frame));
  }
  if (tpl.lpbar) {
    const c = info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5);
    const half = Math.max(34, Math.abs(info.hands.R.grip.z - info.hands.L.grip.z) / 2 + 8);
    G.add(rod(c.clone().setZ(-half), c.clone().setZ(half), 1.0, M.chrome));
    for (const s of [1, -1]) G.add(rod(c.clone().setZ(s * half), c.clone().setZ(s * (half + 4)).add(new V3(0, -2.5, 0)), 1.0, M.chrome));
    const pulley = W2(tpl.pull[0], tpl.pull[1], front);
    G.add(rod(c, pulley, 0.35, M.cable, 8));
    G.add(rod(pulley.clone().setZ(-2), pulley.clone().setZ(2), 3, M.frame, 20));
    // braço superior da estação: da roldana até a torre
    const tw = (tpl.props || []).find(isTower);
    if (tw) {
      const tx = W2(tw.r[0] + tw.r[2] / 2, tpl.pull[1] - 3, front);
      G.add(beam(pulley.clone().add(new V3(0, 3, 0)), tx, 5, M.frame, 7));
      G.add(beam(new V3(tx.x, 150, 0), tx, 9, M.frame, 16));
    }
  }
  if (tpl.tbar) {
    const c = info.hands.R.grip.clone().add(info.hands.L.grip).multiplyScalar(0.5);
    const piv = W2(30, 176, front);
    const d = c.clone().sub(piv).normalize();
    G.add(rod(piv, c.clone().addScaledVector(d, 16), 1.3, M.chrome));
    G.add(rod(c.clone().setZ(-9), c.clone().setZ(9), 1.1, M.grip));
    G.add(plateAt(c.clone().addScaledVector(d, 8), d, 10, 2.6));
    G.add(plateAt(c.clone().addScaledVector(d, 11), d, 8, 2.3));
    const b = box(8, 4, 8, M.frame, 1); b.position.copy(piv).setY(2); G.add(b);
  }
  if (tpl.plate) G.add(legPressSled(info, tpl));
  return G;
}

// ---------------------------------------------------------------- equipamento pelo código
function gearProps(ctx) {
  const { gear, info, tpl, h, ex, k } = ctx;
  const G = new THREE.Group();
  const hands = info.hands;
  const attach = tpl.attach && ['bb', 'sm', 'bp', 'ez'].includes(gear) ? tpl.attach : 'hands';
  const t = info.torsoDir.clone().normalize();
  const fwd = info.front ? new V3(1, 0, 0) : new V3(t.y, -t.x, 0);
  const at = {
    back: info.neck.clone().addScaledVector(fwd, -6.8).addScaledVector(t, -2.6),
    front: info.neck.clone().addScaledVector(fwd, 7.5).addScaledVector(t, -3.5),
    hip: info.hip.clone().addScaledVector(fwd, 9.5).addScaledVector(t, 3),
    chest: info.shoulderMid.clone().addScaledVector(fwd, 12).addScaledVector(t, -8),
  };
  const gripMid = hands.R.grip.clone().add(hands.L.grip).multiplyScalar(0.5);
  const two = hands.R.grip.distanceTo(hands.L.grip) > 4;
  if (gear === 'bb' || gear === 'sm' || gear === 'ez') {
    const c = attach === 'hands' ? gripMid : at[attach] || gripMid;
    G.add(barbell(c, new V3(0, 0, 1), h.barKind || (gear === 'ez' ? 'ez' : 'bb'), h.barLen));
    if (gear === 'sm') G.add(smithRails(c, ctx));
  } else if (gear === 'db') {
    if (h.oneDumbbell) G.add(dumbbell(h.oneDumbbell(info, at), h.oneDumbbellAxis ? h.oneDumbbellAxis(info) : t, 1.15));
    else for (const s of h.oneHand ? ['R'] : ['R', 'L']) if (hands[s].mode !== 'flat') G.add(dumbbell(hands[s].grip, across(hands[s])));
  } else if (gear === 'bt') {
    for (const s of ['R', 'L']) G.add(bottle(hands[s]));
  } else if (gear === 'pl') {
    for (const s of ['R', 'L']) G.add(plateAt(hands[s].grip.clone().add(new V3(0, -7.5, 0)), new V3(0, 0, 1), 9, 2.2));
  } else if (gear === 'gr') {
    for (const s of ['R', 'L']) G.add(gripper(hands[s], k));
  } else if (gear === 'bp') {
    if (attach === 'back') G.add(backpack(info.shoulderMid.clone().addScaledVector(fwd, -11).addScaledVector(t, -11), t, fwd));
    else if (attach === 'hip') G.add(backpack(at.hip.clone().addScaledVector(fwd, 2), fwd.clone().negate(), t));
    else G.add(backpack((two && hands.R.grip.distanceTo(hands.L.grip) > 14 ? hands.R.grip.clone() : gripMid).add(new V3(0, -11, 0)), new V3(0, 1, 0), fwd, true));
  } else if (gear === 'cb') {
    G.add(cables(ctx, 'cable'));
  } else if (gear === 'bd') {
    G.add(cables(ctx, 'band'));
  } else if (gear === 'mb') {
    G.add(miniband(info));
  } else if (gear === 'mc' && h.handles) {
    for (const s of ['R', 'L']) G.add(rod(hands[s].grip.clone().addScaledVector(across(hands[s]), -6), hands[s].grip.clone().addScaledVector(across(hands[s]), 6), 1.3, M.grip));
  }
  if (gear === 'cd' || h.cardio) {
    if (tpl === E.TPL.treadmill || h.cardio === 'treadmill') G.add(treadmill(info, k));
    else if (tpl === E.TPL.bike || h.cardio === 'bike') G.add(bike(info, k));
    else if (tpl === E.TPL.stairs || h.cardio === 'stairs') G.add(stairs(info, k));
  }
  void ex;
  return G;
}

/** eixo da barra/halter na mão (atravessa a palma) */
export function across(hd) { return new V3().crossVectors(hd.dir, hd.palm).normalize(); }

export function barbell(c, axis, kind = 'bb', len) {
  const G = new THREE.Group();
  const ax = axis.clone().normalize();
  const half = len || (kind === 'ez' ? 34 : kind === 'short' ? 24 : 52);
  if (kind === 'ez') {
    // barra W: trecho central com dobras suaves
    const pts = [];
    for (let i = -10; i <= 10; i++) {
      const s = i / 10 * 22;
      const wob = Math.abs(s) > 4 && Math.abs(s) < 16 ? Math.sin((Math.abs(s) - 4) / 12 * Math.PI * 2) * 1.6 : 0;
      pts.push(c.clone().addScaledVector(ax, s).add(new V3(0, wob, 0)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    G.add(mesh(new THREE.TubeGeometry(curve, 40, 1.0, 10), M.chrome));
    for (const s of [1, -1]) G.add(rod(c.clone().addScaledVector(ax, s * 22), c.clone().addScaledVector(ax, s * half), 1.0, M.chrome));
  } else G.add(rod(c.clone().addScaledVector(ax, -half), c.clone().addScaledVector(ax, half), 1.05, M.chrome));
  const o0 = kind === 'ez' ? 25 : kind === 'short' ? 17 : 38;
  for (const s of [1, -1]) {
    const o = c.clone().addScaledVector(ax, s * o0);
    G.add(rod(o.clone().addScaledVector(ax, -s * 1.6), o.clone().addScaledVector(ax, s * 0.4), 2.1, M.chrome));
    G.add(plateAt(o.clone().addScaledVector(ax, s * 2.4), ax, kind === 'ez' ? 7.6 : kind === 'short' ? 5.6 : 9.0, 2.6));
    if (kind !== 'short') G.add(plateAt(o.clone().addScaledVector(ax, s * 5.3), ax, kind === 'ez' ? 6.2 : 7.4, 2.3));
    G.add(rod(o.clone().addScaledVector(ax, s * 6.8), o.clone().addScaledVector(ax, s * 8.6), 1.9, M.chrome));
  }
  return G;
}

export function dumbbell(c, axis, scale = 1) {
  const G = new THREE.Group();
  const ax = axis.clone().normalize();
  G.add(rod(c.clone().addScaledVector(ax, -6.5 * scale), c.clone().addScaledVector(ax, 6.5 * scale), 1.0 * scale, M.chrome));
  for (const s of [1, -1]) {
    const hd = mesh(new THREE.CylinderGeometry(4.2 * scale, 4.2 * scale, 4.4 * scale, 6), M.plate);
    hd.position.copy(c).addScaledVector(ax, s * 7.8 * scale);
    hd.quaternion.setFromUnitVectors(new V3(0, 1, 0), ax);
    G.add(hd);
  }
  return G;
}

function bottle(hd) {
  const G = new THREE.Group();
  const ax = hd.dir.clone().normalize().negate().add(across(hd).multiplyScalar(0.0)).normalize();
  const a = across(hd);
  // a garrafa atravessa a mão na vertical do punho fechado
  const c = hd.grip.clone();
  const body = mesh(new THREE.CylinderGeometry(3.3, 3.3, 17, 20), M.bottle);
  body.position.copy(c).addScaledVector(a, -2.5);
  body.quaternion.setFromUnitVectors(new V3(0, 1, 0), a);
  G.add(body);
  const cap = mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.4, 14), M.cap);
  cap.position.copy(c).addScaledVector(a, 7.2);
  cap.quaternion.setFromUnitVectors(new V3(0, 1, 0), a);
  G.add(cap);
  void ax;
  return G;
}

function gripper(hd, k) {
  const G = new THREE.Group();
  const a = across(hd), p = hd.palm.clone();
  const open = 4.5 - 3.4 * Math.min(1, Math.max(0, k));
  const top = hd.grip.clone().addScaledVector(a, 6);
  G.add(rod(top, hd.grip.clone().addScaledVector(a, -5).addScaledVector(p, -open / 2), 0.9, M.grip));
  G.add(rod(top, hd.grip.clone().addScaledVector(a, -5).addScaledVector(p, open / 2 + 1.5), 0.9, M.grip));
  const sp = mesh(new THREE.TorusGeometry(1.4, 0.35, 8, 20), M.chrome); sp.position.copy(top); G.add(sp);
  return G;
}

function backpack(c, up, fwd, handle = false) {
  const G = new THREE.Group();
  const u = up.clone().normalize(), f = fwd.clone().normalize();
  const x = new V3().crossVectors(u, f).normalize();
  const b = box(18, 22, 10, M.pack, 3.5);
  b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, f));
  b.position.copy(c);
  G.add(b);
  const pk = box(12, 9, 3, M.pack, 1.4);
  pk.quaternion.copy(b.quaternion);
  pk.position.copy(c).addScaledVector(f, -6).addScaledVector(u, -4);
  G.add(pk);
  if (handle) G.add(rod(c.clone().addScaledVector(u, 11).addScaledVector(x, -3), c.clone().addScaledVector(u, 11).addScaledVector(x, 3), 0.7, M.grip));
  return G;
}

/** cabo/elástico da(s) mão(s) (ou tornozelo) até a âncora do template, com torre de polia quando é cabo */
function cables(ctx, kind) {
  const { tpl, info, h, ex, front } = ctx;
  const G = new THREE.Group();
  const hands = info.hands;
  let pulls = tpl.pull ? (Array.isArray(tpl.pull[0]) ? tpl.pull : [tpl.pull]) : [];
  if (kind === 'band' && (!pulls.length || h.bandUnderFeet)) pulls = [[100, 176]];
  const id = (ex && ex.id) || '';
  if (h.bandAnchor) pulls = [h.bandAnchor];
  const rope = h.rope || /corda/.test(id), single = h.oneHand || /unilateral/.test(id) || tpl.pullFrom;
  pulls.forEach((an, i) => {
    let anchor = W2(an[0], an[1], front);
    if (kind === 'band' && an[1] >= 165) {
      // elástico preso sob os pés
      anchor = info.feet.R.ankle.clone().add(info.feet.L.ankle).multiplyScalar(0.5); anchor.y = 1;
    }
    if (h.anchorOffset) anchor.add(new V3(...h.anchorOffset));
    let from;
    if (tpl.pullFrom || h.bandFromAnkle) from = info.feet[tpl.pullFrom === 'ankle2' ? 'L' : 'R'].ankle.clone();
    else if (pulls.length > 1) from = hands[i ? 'R' : 'L'].grip.clone();
    else if (single) from = hands[h.cableHand || 'R'].grip.clone();
    else from = hands.R.grip.clone().add(hands.L.grip).multiplyScalar(0.5);
    if (kind === 'cable') {
      // puxador
      if (tpl.pullFrom) {
        G.add(mesh(new THREE.TorusGeometry(3.4, 0.9, 10, 24), M.grip).translateX(from.x).translateY(from.y).translateZ(from.z));
      } else if (rope && !single) {
        const end = from.clone().lerp(anchor, Math.min(0.9, 9 / Math.max(9, from.distanceTo(anchor))));
        for (const s of ['R', 'L']) G.add(rod(hands[s].grip, end, 0.9, M.grip, 10));
        from = end;
      } else if (!single && pulls.length === 1) {
        G.add(rod(hands.R.grip.clone().addScaledVector(new V3(0, 0, 1), 6), hands.L.grip.clone().addScaledVector(new V3(0, 0, 1), -6), 1.0, M.chrome));
      } else {
        const hd = single || pulls.length === 1 ? hands[h.cableHand || 'R'] : hands[i ? 'R' : 'L'];
        G.add(rod(hd.grip.clone().addScaledVector(across(hd), -5), hd.grip.clone().addScaledVector(across(hd), 5), 1.2, M.grip));
      }
      // cableVia: ponto por onde o cabo passa encostado no corpo (ex.: entre as pernas na rosca saco)
      const via = h.cableVia && h.cableVia(info, from, anchor);
      const cr = h.cableR || 0.38;
      if (via) { G.add(rod(from, via, cr, M.cable, 8)); G.add(rod(via, anchor, cr, M.cable, 8)); } else G.add(rod(from, anchor, cr, M.cable, 8));
      const pul = mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.6, 20), M.frame);
      pul.position.copy(anchor); pul.rotation.x = Math.PI / 2; G.add(pul);
      if (!(tpl.props || []).some(isTower) && !h.noTower) G.add(tower(an[0] + (an[0] > 100 ? 6 : -6), front, 'cb', tpl));
    } else {
      G.add(rod(from, anchor, 0.75, M.band, 10));
      if (!tpl.pullFrom && !h.bandFromAnkle && pulls.length === 1 && !single && hands.R.grip.distanceTo(hands.L.grip) > 6) {
        // dois lados do elástico, um em cada mão
        G.add(rod(hands.L.grip, anchor, 0.75, M.band, 10));
      }
      for (const s of single ? [h.cableHand || 'R'] : ['R', 'L']) if (!tpl.pullFrom && !h.bandFromAnkle) G.add(rod(hands[s].grip.clone().addScaledVector(across(hands[s]), -4.5), hands[s].grip.clone().addScaledVector(across(hands[s]), 4.5), 1.1, M.grip));
    }
  });
  return G;
}

function miniband(info) {
  const G = new THREE.Group();
  const pts = [];
  for (const s of ['R', 'L']) {
    const f = info.feet[s];
    const c = f.hip.clone().lerp(f.knee, 0.84);
    pts.push(c);
    const ax = f.knee.clone().sub(f.hip).normalize();
    const ring = mesh(new THREE.TorusGeometry(5.6, 0.6, 8, 28), M.band);
    ring.position.copy(c);
    ring.quaternion.setFromUnitVectors(new V3(0, 0, 1), ax);
    G.add(ring);
  }
  G.add(rod(pts[0].clone().add(new V3(1.5, 0, -4)), pts[1].clone().add(new V3(1.5, 0, 4)), 0.6, M.band));
  G.add(rod(pts[0].clone().add(new V3(-1.5, 0, -4)), pts[1].clone().add(new V3(-1.5, 0, 4)), 0.6, M.band));
  return G;
}

function smithRails(c, ctx) {
  const G = new THREE.Group();
  const x = ctx.h._smithX ?? c.x;
  for (const s of [1, -1]) {
    G.add(rod(new V3(x, 0, s * 46), new V3(x, 158, s * 46), 1.4, M.chrome));
    const b = box(10, 4, 10, M.frame, 1); b.position.set(x, 2, s * 46); G.add(b);
    const hook = box(4, 5, 3, M.frame, 0.8); hook.position.set(x, c.y, s * 46); G.add(hook);
  }
  G.add(beam(new V3(x, 160, -50), new V3(x, 160, 50), 5, M.frame, 7, new V3(1, 0, 0)));
  G.add(beam(new V3(x - 30, 2, -46), new V3(x + 30, 2, -46), 4, M.frame, 7));
  G.add(beam(new V3(x - 30, 2, 46), new V3(x + 30, 2, 46), 4, M.frame, 7));
  return G;
}

// ---------------------------------------------------------------- leg press 45°
function legPressSled(info, tpl) {
  const G = new THREE.Group();
  const fR = info.feet.R, fL = info.feet.L;
  // trilhos: linha metálica do template
  const rail = (tpl.props || []).find((p) => p.l && p.c === 'metal');
  const a = W2(rail.l[0], rail.l[1], false), b = W2(rail.l[2], rail.l[3], false);
  const d = b.clone().sub(a).normalize();
  for (const s of [1, -1]) G.add(rod(a.clone().setZ(s * 19), b.clone().setZ(s * 19), 1.3, M.chrome));
  G.add(beam(a.clone().setZ(0).add(new V3(0, -1, 0)), a.clone().add(new V3(-2, -1, 0)).setY(1), 6, M.frame, 44));
  const top = b.clone(); const leg = box(5, top.y, 5, M.frame, 1); leg.position.set(top.x, top.y / 2, 19); G.add(leg);
  const leg2 = leg.clone(); leg2.position.z = -19; G.add(leg2);
  // prato sob as solas: plano perpendicular aos trilhos, encostado nos pés
  const mid = fR.ankle.clone().add(fL.ankle).multiplyScalar(0.5);
  const sole = mid.clone().addScaledVector(d, 6.5);
  const n = d.clone();
  const plate = box(2.4, 34, 44, M.frame, 1);
  const y = new V3(-n.y, n.x, 0), z = new V3(0, 0, 1);
  plate.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n, y, z));
  plate.position.copy(sole);
  G.add(plate);
  // carro no trilho (atrás do prato), anilhas nos pinos laterais, por fora das pernas
  const car = sole.clone().addScaledVector(n, 5.5);
  const sled = box(5, 16, 40, M.frame, 1.2); sled.quaternion.copy(plate.quaternion); sled.position.copy(car); G.add(sled);
  for (const s of [1, -1]) {
    G.add(rod(car.clone().setZ(s * 20), car.clone().setZ(s * 40), 1.4, M.chrome));
    G.add(plateAt(car.clone().setZ(s * 33), new V3(0, 0, 1), 9.5, 2.6));
    // pegadores ao lado do assento
  }
  return G;
}

// ---------------------------------------------------------------- cardio
function treadmill(info, k) {
  const G = new THREE.Group();
  const top = 12.0, x0 = -74, x1 = 66, W = 21;
  const deck = box(x1 - x0, top - 1.5, 2 * W + 6, M.frameLight, 1.5); deck.position.set((x0 + x1) / 2, (top - 1.5) / 2 + 0.5, 0); G.add(deck);
  for (const s of [1, -1]) { const r = box(x1 - x0 - 4, 2.2, 4.4, M.frameLight, 1); r.position.set((x0 + x1) / 2, top + 0.2, s * (W + 2.6)); G.add(r); }
  const belt = box(x1 - x0 - 10, 1.0, 2 * W, M.belt, 0.4); belt.position.set((x0 + x1) / 2 - 3, top - 0.5, 0); G.add(belt);
  const gap = (120 - 76) / 0.6 / 5, off = ((5 * k) % 1) * gap;
  for (let i = 0; i < 12; i++) {
    const x = x0 + 4 + i * gap - off;
    if (x < x0 + 3 || x > x1 - 10) continue;
    const m = box(1.2, 0.3, 2 * W - 2, M.beltMark, 0.1); m.position.set(x, top + 0.05, 0); m.userData.noFrame = true; G.add(m);
  }
  const hood = box(26, 18, 2 * W + 8, M.frameLight, 4); hood.position.set(x1 + 2, 9, 0); G.add(hood);
  for (const s of [1, -1]) {
    G.add(beam(new V3(x1 + 6, 12, s * (W + 3)), new V3(60, 98, s * (W + 1)), 4.2, M.frame, 3.4));
    G.add(beam(new V3(61, 79, s * (W + 1)), new V3(44, 78, s * (W + 1)), 2.6, M.frame, 2.6));
  }
  const con = box(28, 12, 2 * W + 6, M.frame, 2.5); con.position.set(60, 104, 0); con.rotation.z = -0.25; G.add(con);
  const scr = box(16, 0.6, 22, M.screen, 0.25); scr.rotation.z = 1.32; scr.position.set(47.6, 105.2, 0); G.add(scr);
  void info;
  return G;
}

/** bike ergométrica: pedivela e pedais acompanham os pés (mesmo círculo do motor 2D) */
function bike(info, k) {
  const G = new THREE.Group();
  const BK = E.BK; // { cx, cy, r }
  const c = W2(BK.cx, BK.cy, false);
  const TAU = Math.PI * 2;
  // quadro: base, tubo do selim, tubo do guidão, volante
  G.add(beam(new V3(-40, 2, 0), new V3(66, 2, 0), 5, M.frame, 8));
  for (const x of [-38, 62]) { const f = box(6, 3.5, 40, M.frame, 1.4); f.position.set(x, 1.8, 0); G.add(f); }
  const seatPost = W2(89, 107, false);
  G.add(beam(new V3(-16, 2, 0), seatPost, 5, M.frameLight, 6));
  G.add(beam(c, seatPost.clone().lerp(c, 0.0), 4.5, M.frameLight, 5.5));
  const seat = box(22, 4.5, 14, M.pad, 2); seat.position.copy(W2(87, 103, false)); G.add(seat);
  const head = W2(138, 116, false), bar = W2(140, 87, false);
  G.add(beam(c, head, 5.5, M.frameLight, 6));
  G.add(beam(new V3(head.x + 4, 2, 0), head, 6, M.frameLight, 7));
  G.add(beam(head, bar, 4, M.frame, 4));
  G.add(rod(bar.clone().setZ(-16), bar.clone().setZ(16), 1.4, M.grip));
  for (const s of [1, -1]) G.add(rod(bar.clone().setZ(s * 16), bar.clone().setZ(s * 16).add(new V3(9, 1.5, 0)), 1.4, M.grip));
  const scr = box(10, 7, 14, M.screen, 1.5); scr.position.copy(bar).add(new V3(1, 7, 0)); scr.rotation.z = -0.3; G.add(scr);
  // volante na frente
  const fw = W2(146, 150, false);
  const wheel = mesh(new THREE.CylinderGeometry(15, 15, 5, 40), M.frameLight); wheel.position.copy(fw); wheel.rotation.x = Math.PI / 2; G.add(wheel);
  const hub = mesh(new THREE.CylinderGeometry(4, 4, 6, 20), M.frame); hub.position.copy(fw); hub.rotation.x = Math.PI / 2; G.add(hub);
  // pedivela: um braço de cada lado, defasados 180°
  const a1 = TAU * k;
  G.add(rod(c.clone().setZ(-11), c.clone().setZ(11), 1.6, M.chrome));
  for (const [s, a] of [['R', a1], ['L', a1 + Math.PI]]) {
    const z = s === 'R' ? 10.5 : -10.5;
    const pp = W2(BK.cx + BK.r * Math.cos(a), BK.cy + BK.r * Math.sin(a), false, z);
    G.add(beam(c.clone().setZ(z), pp, 2.2, M.chrome, 1.6));
    const pedal = box(9, 1.8, 7, M.grip, 0.6);
    // pedal sob o pé
    const f = info.feet[s];
    pedal.position.copy(pp).add(new V3(0, 0, s === 'R' ? 3 : -3));
    void f;
    G.add(pedal);
  }
  const cover = mesh(new THREE.CylinderGeometry(6.5, 6.5, 6, 28), M.frame); cover.position.copy(c); cover.rotation.x = Math.PI / 2; G.add(cover);
  return G;
}

/** simulador de escada: degraus descem continuamente (como no app) */
function stairs(info, k) {
  const G = new THREE.Group();
  const STP = E.STP; // { x, y, d, h }
  const u = ((2 * k) % 1 + 1) % 1;
  for (let n = -1; n <= 4; n++) {
    const lv = n - u;
    if (lv < -0.95 || lv > 3.3) continue;
    const x = STP.x + 6 + lv * STP.d, y = STP.y + 3 - lv * STP.h;
    const st = box(STP.d + 1, 4, 34, M.belt, 0.8);
    st.position.copy(W2(x, y + 2, false));
    G.add(st);
    const lip = box(1.2, 1.2, 34, M.chrome, 0.3); lip.position.copy(W2(x + STP.d / 2, y, false)); G.add(lip);
  }
  // carenagem inclinada nas laterais
  for (const s of [1, -1]) {
    G.add(beam(W2(74, 176, false, s * 19), W2(156, 112, false, s * 19), 14, M.frameLight, 3));
    G.add(beam(W2(160, 176, false, s * 19), W2(158, 64, false, s * 19), 6, M.frame, 4));
  }
  const base = box(110, 4, 44, M.frameLight, 1.5); base.position.copy(W2(118, 175, false)); G.add(base);
  const con = box(28, 13, 40, M.frame, 2.5); con.position.copy(W2(159, 59, false)); G.add(con);
  const scr = box(18, 0.6, 22, M.screen, 0.25); scr.position.copy(W2(150, 56, false)); scr.rotation.z = 1.25; G.add(scr);
  for (const s of [1, -1]) G.add(beam(W2(158, 88, false, s * 21), W2(106, 88, false, s * 21), 2.6, M.frame, 2.6));
  void info;
  return G;
}

function exerciseMat(o) {
  const m = box(o.len || 150, 0.8, o.width || 52, M.mat, 0.35);
  m.position.set(o.x ?? 0, 0.4, o.z ?? 0);
  m.castShadow = false;
  return m;
}
