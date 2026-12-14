// Leva os templates de pose 2D do app (engine2d.js) para o esqueleto 3D.
// 1) resolve de novo o template 2D com os comprimentos do corpo 3D (mesmo IK/âncoras do app);
// 2) leva as juntas para 3D: vista lateral = plano sagital, membro de perto = lado direito (+Z), de longe = esquerdo (-Z);
//    vista frontal = plano frontal (x da tela vira -Z) com profundidade vinda das dicas; segmentos "encurtados" no 2D
//    (uaL, thL... < 1) ganham de volta o comprimento como profundidade (para fora na lateral, para a frente na frontal);
// 3) IK de dois ossos em 3D e orientação de cada osso.
import * as E from '/build/engine2d.js';
import { V3, Q, aim, axisAngle, ik2 } from './rig.js';

export const Y0 = 178.5; // y do chão no motor 2D (sola) -> Y = 0 no mundo
export const to3 = (p, z = 0) => new V3(p[0] - 100, Y0 - p[1], z);
const R2D = Math.PI / 180;
const dirOfAngle = (deg) => new V3(Math.sin(deg * R2D), -Math.cos(deg * R2D), 0);
const Z = new V3(0, 0, 1), Yv = new V3(0, 1, 0), X = new V3(1, 0, 0);
const SIDES = { R: { sign: 1 }, L: { sign: -1 } };
const ABS_KEYS = ['footAt', 'footAt2', 'handAt', 'handAt2'];

export class Retarget {
  constructor(rig) {
    this.rig = rig;
    const H = (n) => rig.head(n), T = (n) => rig.tail(n);
    this.restTorso = H('neck01').normalize();
    this.rest = {};
    for (const s of ['R', 'L']) {
      const hip = H('upperleg01.' + s), knee = H('lowerleg01.' + s), ank = H('foot.' + s);
      const sh = H('upperarm01.' + s), elb = H('lowerarm01.' + s), wr = H('wrist.' + s);
      const knuckle = T('metacarpal2.' + s), idx = T('metacarpal1.' + s), pinky = T('metacarpal4.' + s);
      const handDir = knuckle.clone().sub(wr).normalize();
      const across = idx.clone().sub(pinky);
      const palmN = new V3().crossVectors(handDir, across).normalize();
      const tip = T('finger3-3.' + s).sub(knuckle);
      if (tip.sub(handDir.clone().multiplyScalar(tip.dot(handDir))).dot(palmN) < 0) palmN.negate();
      const toe = H('toe3-1.' + s).sub(ank); toe.y = 0;
      const ua = elb.clone().sub(sh).normalize(), fa = wr.clone().sub(elb).normalize();
      this.rest[s] = {
        thigh: knee.clone().sub(hip).normalize(), shin: ank.clone().sub(knee).normalize(),
        ua, fa, armSide: new V3().crossVectors(ua, fa).normalize(),
        handDir, palmN, across: across.normalize(), footFwd: toe.normalize(),
        flexAxis: new V3().crossVectors(handDir, palmN).normalize(),
      };
    }
    const d = (a, b) => H(a).distanceTo(H(b));
    this.TH = d('upperleg01.R', 'lowerleg01.R');
    this.SH = d('lowerleg01.R', 'foot.R');
    this.UA = d('upperarm01.R', 'lowerarm01.R');
    this.FA = d('lowerarm01.R', 'wrist.R');
    this.GRIP = 7.6; // punho -> centro da mão fechada (eixo da barra)
    this.T = H('upperarm01.R').dot(this.restTorso);
    this.ANKLE_H = rig.ankleHeight;
    this.VA = this.ANKLE_H - 4.5; // o app desenha a sola 4,5 abaixo do "tornozelo"
    // pele do pé e dos dedos (1 em cada 3 vértices), para o apoio no chão; SOLE = altura da sola em pé (o tênis fica abaixo)
    this.feetPts = { R: [], L: [] };
    this.SOLE = Infinity;
    for (let v = 0; v < rig.n; v += 3) {
      let bw = 0, bi = -1;
      for (let j = rig.wOff[v]; j < rig.wOff[v + 1]; j++) if (rig.wVal[j] > bw) { bw = rig.wVal[j]; bi = rig.wIdx[j]; }
      const m = bi >= 0 && /^(?:foot|toe\d-\d)\.([RL])$/.exec(rig.bones[bi].name);
      if (!m) continue;
      const p = new V3(rig.rest[3 * v], rig.rest[3 * v + 1], rig.rest[3 * v + 2]);
      this.feetPts[m[1]].push({ bone: rig.bones[bi].name, p });
      this.SOLE = Math.min(this.SOLE, p.y);
    }
    this.SOLE += this.ANKLE_H - H('foot.R').y; // de coordenada de repouso para altura acima do chão
  }

  /** menor altura da pele do pé (com os dedos) no esqueleto já resolvido */
  footLow(s) {
    let mn = Infinity;
    for (const q of this.feetPts[s]) mn = Math.min(mn, this.rig.xf(q.bone, q.p).y);
    return mn;
  }

  params(tpl, k) { return tpl.at ? tpl.at(E.frac(k)) : E.mix(tpl.A, tpl.B, E.ease(E.clamp01(k))); }

  solve2D(p, engineLengths = false) {
    if (engineLengths) return E.solve(p);
    const save = { ...E.L };
    Object.assign(E.L, { T: this.T, UA: this.UA, FA: this.FA + this.GRIP, TH: this.TH, SH: this.SH + this.VA, FT: 12, NECK: 9, HEAD: 14 });
    try { return E.solve(p); } finally { Object.assign(E.L, save); }
  }

  /** pose completa do template `name` em k. h: dicas 3D (afastamentos, pegada, câmera...). */
  pose(name, k, hints = {}, extra = {}) {
    const tpl0 = E.TPL[name];
    const tpl = hints.use ? Object.assign({}, tpl0, hints.use) : tpl0;
    if (hints.prepare && !hints._prep) hints._prep = hints.prepare(this, name, Object.assign({}, hints, { prepare: null, handPath: null, after: null }));
    let p = this.params(tpl, k);
    if (hints.params) p = hints.params(Object.assign({}, p), k);
    let g = this.solve2D(p);
    // pendurado / apoiado nas mãos: mantém os ângulos dos braços do app e move o corpo até as mãos chegarem na barra
    if (hints.hang) {
      const ge = this.solve2D(p, true);
      const a = ge.arm1, tgt = p.handAt || a.hand;
      const v = (deg, l) => [Math.sin(deg * R2D) * l, Math.cos(deg * R2D) * l];
      const u = v(a.ua, this.UA), f = v(a.fa, this.FA + this.GRIP);
      const shNeed = [tgt[0] - u[0] - f[0], tgt[1] - u[1] - f[1]];
      const dx = shNeed[0] - g.sh[0], dy = shNeed[1] - g.sh[1];
      p = Object.assign({}, p, { x: (p.x ?? 100) + dx, y: (p.y ?? 100) + dy });
      if (p.anchor) p.ay = (p.ay ?? 0) + dy, p.ax = p.ax == null ? null : p.ax + dx;
      g = this.solve2D(p);
    }
    const h = Object.assign({ footZ: 10.5, kneeZ: 10.5, handZ: 19, elbowZ: 20, hand: 'relaxed', palm: 'neutral', toeOut: 6 }, hints);
    const hz = (v, s) => (typeof v === 'function' ? v(k, s, p) : v);
    const front = p.view === 'front';
    const near = (a, b, tol = 7) => Math.hypot(a[0] - b[0], a[1] - b[1]) < tol;
    let leg2 = g.leg2, arm2 = g.arm2;
    if (!front && h.mirrorLegs !== false && g.leg2 !== g.leg1 && near(g.leg1.ankle, g.leg2.ankle) && near(g.leg1.knee, g.leg2.knee)) leg2 = g.leg1;
    if (!front && h.mirrorArms !== false && g.arm2 !== g.arm1 && near(g.arm1.hand, g.arm2.hand, 5) && near(g.arm1.elbow, g.arm2.elbow, 5)) arm2 = g.arm1;
    if (!front && h.swapSides) { const t = leg2; leg2 = g.leg1; g.leg1 = t; }
    // na frontal, a direita da tela é o lado esquerdo do boneco (-Z)
    const legs = front ? { L: g.leg1, R: g.leg2 } : { R: g.leg1, L: leg2 };
    const arms = front ? { L: g.arm1, R: g.arm2 } : { R: g.arm1, L: arm2 };
    const sfx = front ? { L: '', R: '2' } : { R: '', L: '2' };
    // correção de apoio (deitado no banco/chão): desloca o corpo e o que não é alvo absoluto
    const shift = new V3(0, extra.dy || 0, 0);
    const lift = (pt, d) => (front ? new V3(d, Y0 - pt[1], -(pt[0] - 100)) : to3(pt, d));
    const Ax = front ? X : Z;

    const rig = this.rig;
    const world = {}, local = {};
    const d2 = dirOfAngle(p.t ?? 180);
    const torsoDir = front ? new V3(0, d2.y, -d2.x) : d2;
    world.root = aim(this.restTorso, Ax, torsoDir, Ax);
    if (h.torsoTwist) world.root = axisAngle(torsoDir, hz(h.torsoTwist)).multiply(world.root);
    const hip = lift(g.hip, 0).add(shift);
    if (h.hipShift) hip.add(new V3(...hz(h.hipShift)));
    for (const s of ['R', 'L']) {
      const a = arms[s];
      const ua2 = new V3(a.elbow[0] - g.sh[0], -(a.elbow[1] - g.sh[1]), 0).normalize();
      if (front) ua2.set(0, ua2.y, -ua2.x);
      const down = torsoDir.clone().negate();
      const elev = Math.acos(Math.max(-1, Math.min(1, ua2.dot(down)))) / R2D;
      const lift2 = Math.max(0, Math.min(24, (elev - 75) * 0.32)) + (p.sup || 0) * 2.2 + (hz(h.shrug, s) || 0);
      if (lift2) local['clavicle.' + s] = axisAngle(X, -SIDES[s].sign * lift2);
    }
    let hd = p.hd || 0;
    const lean = front ? 0 : 180 - (p.t ?? 180);
    if (h.lookAhead !== false && lean > 8 && lean < 70) hd += lean * (h.lookAhead ?? 0.5);
    if (h.headTilt) hd += hz(h.headTilt);
    if (hd) for (const n of ['neck01', 'neck02', 'neck03', 'head']) local[n] = axisAngle(Ax, hd / 4);
    if (h.headTurn) for (const n of ['neck02', 'neck03', 'head']) local[n] = (local[n] || new Q()).clone().premultiply(axisAngle(Yv, hz(h.headTurn) / 3));
    rig.solve({ hip, world, local });

    const info = { hands: {}, feet: {}, g, p, hip, tpl, front, k };
    const isAbs = (key, s) => p[key + sfx[s]] != null || (sfx[s] === '2' && key === 'footAt' && p.footAt && !p.footAt2 && p.th2 == null && !front);
    for (const s of ['R', 'L']) {
      const S = SIDES[s], R = this.rest[s];
      // ---------- perna ----------
      const lg = legs[s];
      const hip3 = rig.jointHead('upperleg01.' + s);
      const kneeV = lg.knee, ankV = lg.ankle;
      const sd = [ankV[0] - kneeV[0], ankV[1] - kneeV[1]];
      const sl = Math.hypot(sd[0], sd[1]) || 1;
      const ank2 = [ankV[0] - (sd[0] / sl) * this.VA, ankV[1] - (sd[1] / sl) * this.VA];
      // comprimentos encurtados no 2D -> profundidade (para fora na lateral, para a frente na frontal)
      const thL = Math.abs(p['thL' + sfx[s]] ?? p.thL ?? 1), shL = Math.abs(p['shL' + sfx[s]] ?? p.shL ?? 1);
      const dT = this.TH * Math.sqrt(Math.max(0, 1 - thL * thL)), dS = this.SH * Math.sqrt(Math.max(0, 1 - shL * shL));
      const legDepth = front ? (h.legDepthDir ?? 1) : S.sign;
      const zA = (front ? hz(h.footX ?? 1.5, s) : S.sign * hz(h.footZ, s)) + legDepth * (dT + dS * (h.shinDepthDir ?? 1));
      const zK = (front ? hz(h.kneeX ?? 14, s) : S.sign * hz(h.kneeZ, s)) + legDepth * dT;
      const target = lift(ank2, zA);
      if (!isAbs('footAt', s)) target.add(shift);
      if (h.footOffset) target.add(new V3(...hz(h.footOffset, s)));
      if (h.footPath) target.copy(h.footPath(k, s, target, hints._prep, info));
      const pole = lift(kneeV, zK).add(shift);
      if (h.kneePole) pole.add(new V3(...hz(h.kneePole, s)));
      const swing = h.legSwing ? hz(h.legSwing, s) : 0;
      if (swing) {
        // abdução da perna inteira em torno do eixo do corpo (fire hydrant)
        const q = axisAngle(h.legSwingAxis ? new V3(...h.legSwingAxis) : X, -S.sign * swing);
        target.sub(hip3).applyQuaternion(q).add(hip3);
        pole.sub(hip3).applyQuaternion(q).add(hip3);
      }
      const fl = extra.footLift && extra.footLift[s];
      if (fl) { target.y += fl; pole.y += fl; }
      const { J: knee3, E: ank3 } = ik2(hip3, target, this.TH, this.SH, pole);
      const thighD = knee3.clone().sub(hip3), shinD = ank3.clone().sub(knee3);
      const lside = hinge(thighD, shinD, Z.clone().negate());
      const qT = aim(R.thigh, Z.clone().negate(), thighD, lside);
      const qS = aim(R.shin, Z.clone().negate(), shinD, lside);
      world['upperleg01.' + s] = qT; world['upperleg02.' + s] = qT;
      world['lowerleg01.' + s] = qS; world['lowerleg02.' + s] = qS;
      // pé: direção da ponta no app (na frontal, perpendicular à canela, para a frente)
      let fd;
      if (front) {
        fd = X.clone().sub(shinD.clone().normalize().multiplyScalar(X.dot(shinD.clone().normalize())));
        if (fd.lengthSq() < 1e-4) fd = new V3(0, -1, 0);
        fd.normalize();
      } else fd = new V3(lg.toe[0] - ankV[0], -(lg.toe[1] - ankV[1]), 0).normalize();
      if (h.footDir) fd = new V3(...hz(h.footDir, s)).normalize();
      const yaw = axisAngle(Yv, -S.sign * hz(h.toeOut, s));
      const fFwd = fd.clone().applyQuaternion(yaw);
      const fSide = new V3().crossVectors(fFwd, new V3(0, 1, 0)).lengthSq() > 1e-4 ? Z.clone().applyQuaternion(yaw) : lside.clone().negate();
      world['foot.' + s] = aim(R.footFwd, Z, fFwd, fSide);
      const ftDeg = Math.atan2(fd.x, -fd.y) / R2D;
      const toeBend = h.toeBend != null ? hz(h.toeBend, s) : (front ? 0 : Math.max(0, Math.min(75, (80 - ftDeg) * 0.95)));
      if (toeBend > 1) for (let t = 1; t <= 5; t++) local[`toe${t}-1.${s}`] = axisAngle(Z, toeBend);
      info.feet[s] = { ankle: ank3, knee: knee3, hip: hip3, fwd: fFwd, toe: lift(lg.toe, zA) };

      // ---------- braço ----------
      const a = arms[s];
      const sh3 = rig.jointHead('upperarm01.' + s);
      let mode = hz(typeof h.hand === 'object' ? h.hand[s] : h.hand, s);
      if (mode === 'auto') mode = surfaceUnder(a.hand, tpl) ? 'flat' : h.gripAuto || 'relaxed';
      const uaL = Math.abs(p['uaL' + sfx[s]] ?? p.uaL ?? 1), faL = Math.abs(p['faL' + sfx[s]] ?? p.faL ?? 1);
      const dU = this.UA * Math.sqrt(Math.max(0, 1 - uaL * uaL)), dF = (this.FA + this.GRIP) * Math.sqrt(Math.max(0, 1 - faL * faL));
      const armDepth = front ? (h.armDepthDir ?? 1) : S.sign;
      const handIsTarget = isAbs('handAt', s) || p['handT' + sfx[s]] != null;
      const zH = (front ? hz(h.handX ?? 3, s) : S.sign * hz(h.handZ, s)) + (handIsTarget && !front ? 0 : armDepth * (dU + dF));
      const zE = (front ? hz(h.elbowX ?? -5, s) : S.sign * hz(h.elbowZ, s)) + armDepth * dU * 1.2;
      const hand3 = lift(a.hand, zH);
      if (!isAbs('handAt', s)) hand3.add(shift);
      if (h.handOffset) hand3.add(new V3(...hz(h.handOffset, s)));
      info.sh3 = sh3; info.side = s;
      if (h.handPath) hand3.copy(h.handPath(k, s, hand3, hints._prep, info));
      const pole2 = lift(a.elbow, zE).add(shift);
      if (h.elbowPole) pole2.add(new V3(...hz(h.elbowPole, s)));
      if (h.elbowAt) pole2.copy(h.elbowAt(k, s, hand3, info));
      let elb3, wr3, gripPt = hand3.clone();
      if (mode === 'flat') {
        // palma apoiada: o punho fica ~3,4 acima da superfície, um pouco atrás do centro da palma
        const fdir = h.flatDir ? new V3(...hz(h.flatDir, s)) : new V3(1, 0, 0);
        const wT = hand3.clone().addScaledVector(fdir, -4.6); wT.y = h.floorHands ? 3.4 + (h.mat ? 0.8 : 0) : hand3.y - 1.1;
        const r = ik2(sh3, wT, this.UA, this.FA, pole2);
        elb3 = r.J; wr3 = r.E;
      } else {
        const r = ik2(sh3, hand3, this.UA, this.FA + this.GRIP, pole2);
        elb3 = r.J; gripPt = r.E;
        wr3 = elb3.clone().lerp(r.E, this.FA / (this.FA + this.GRIP));
      }
      const uaD = elb3.clone().sub(sh3), faD = wr3.clone().sub(elb3);
      const aside = hinge(uaD, faD, Z);
      const qU = aim(R.ua, R.armSide, uaD, aside);
      world['upperarm01.' + s] = qU; world['upperarm02.' + s] = qU;
      const qA = aim(R.fa, R.armSide, faD, aside);
      const fan = faD.clone().normalize();
      let hDir = fan.clone(), pN;
      const medial = Z.clone().multiplyScalar(-S.sign);
      const palm = hz(typeof h.palm === 'object' ? h.palm[s] : h.palm, s);
      if (mode === 'flat') {
        hDir = h.flatDir ? new V3(...hz(h.flatDir, s)).normalize() : new V3(1, 0, 0.12 * S.sign).normalize();
        pN = new V3(0, -1, 0);
      } else if (palm === 'sup') pN = new V3().crossVectors(aside, fan);
      else if (palm === 'pro') pN = new V3().crossVectors(fan, aside);
      else if (palm === 'down') pN = new V3(0, -1, 0);
      else if (palm === 'up') pN = new V3(0, 1, 0);
      else if (palm === 'back') pN = new V3(-1, 0, 0);
      else if (palm === 'fwd') pN = new V3(1, 0, 0);
      else if (palm === 'in') pN = medial.clone();
      else pN = medial.clone();
      if (h.palmTwist) pN.applyQuaternion(axisAngle(fan, hz(h.palmTwist, s) * S.sign));
      // palma pedida; se ficar paralela à mão, tenta medial, frente, cima
      for (const alt of [null, medial, X, Yv]) {
        if (alt) pN = alt.clone();
        pN.sub(hDir.clone().multiplyScalar(pN.dot(hDir)));
        if (pN.lengthSq() > 0.02) break;
      }
      pN.normalize();
      if (h.wristBend && mode !== 'flat') hDir.applyQuaternion(axisAngle(new V3().crossVectors(hDir, pN), hz(h.wristBend, s)));
      // ângulo do punho do app (hw: rosca de punho, hand grip): gira a mão no plano do desenho
      const hw = p['hw' + sfx[s]] ?? p.hw;
      if (hw != null && !front && mode !== 'flat') {
        const q = axisAngle(Z, hw);
        hDir.applyQuaternion(q); pN.applyQuaternion(q);
        gripPt = wr3.clone().addScaledVector(hDir, this.GRIP);
      }
      const qH = aim(R.handDir, R.palmN, hDir, pN);
      const n0 = R.palmN.clone().applyQuaternion(qA);
      n0.sub(fan.clone().multiplyScalar(n0.dot(fan))).normalize();
      const n1 = pN.clone().sub(fan.clone().multiplyScalar(pN.dot(fan)));
      let phi = 0;
      if (n1.lengthSq() > 1e-4) { n1.normalize(); phi = Math.atan2(new V3().crossVectors(n0, n1).dot(fan), n0.dot(n1)); }
      world['lowerarm01.' + s] = axisAngle(fan, (phi * 0.45) / R2D).multiply(qA);
      world['lowerarm02.' + s] = axisAngle(fan, (phi * 0.9) / R2D).multiply(qA);
      world['wrist.' + s] = qH;
      this.fingers(local, world, s, mode, qH);
      info.hands[s] = { grip: gripPt, wrist: wr3, elbow: elb3, shoulder: sh3, dir: hDir, palm: pN, mode, hand2: a.hand };
    }
    rig.solve({ hip, world, local });
    // apoio dos pés: o pé (com os dedos) não atravessa o chão nem o colchonete; se atravessar, sobe o alvo do
    // tornozelo o que faltar e refaz a pose (até 2 vezes: na vista frontal a direção do pé depende da canela)
    if (h.footFloor !== false && (extra.footPass || 0) < 2) {
      const top = (h.mat ? 0.8 : 0) + this.SOLE - 0.4;
      const lift = Object.assign({ R: 0, L: 0 }, extra.footLift);
      let more = false;
      for (const s of ['R', 'L']) {
        const need = top - this.footLow(s);
        if (need > 0.3) { lift[s] += need; more = true; }
      }
      if (more) return this.pose(name, k, hints, Object.assign({}, extra, { footLift: lift, footPass: (extra.footPass || 0) + 1 }));
    }
    info.world = world; info.local = local;
    info.shoulderMid = rig.jointHead('upperarm01.R').add(rig.jointHead('upperarm01.L')).multiplyScalar(0.5);
    info.neck = rig.jointHead('neck01');
    info.torsoDir = torsoDir;
    if (h.after) h.after(info, k, hints._prep);
    return info;
  }

  fingers(local, world, s, mode, qHand) {
    const R = this.rest[s], rig = this.rig;
    const curl = { grip: [64, 86, 56], fist: [82, 100, 68], relaxed: [12, 22, 14], flat: [-8, -6, -4], open: [2, 6, 6], hook: [40, 70, 50], pinch: [28, 40, 30] }[mode] || [12, 22, 14];
    const thumb = { grip: [28, 34, 30], fist: [34, 40, 38], relaxed: [8, 10, 12], flat: [-10, 0, 4], open: [0, 4, 6], hook: [10, 14, 14], pinch: [30, 20, 10] }[mode] || [8, 10, 12];
    for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) local[`finger${f}-${j}.${s}`] = axisAngle(R.flexAxis, curl[j - 1]);
    if (!R.thumbAxes) {
      R.thumbAxes = [1, 2, 3].map((j) => {
        const b = rig.b(`finger1-${j}.${s}`);
        const t = b.tail.clone().sub(b.head).normalize();
        const m = R.across.clone().multiplyScalar(-0.75).add(R.palmN.clone().multiplyScalar(0.65));
        m.sub(t.clone().multiplyScalar(m.dot(t))).normalize();
        return new V3().crossVectors(t, m).normalize();
      });
    }
    for (let j = 1; j <= 3; j++) local[`finger1-${j}.${s}`] = axisAngle(R.thumbAxes[j - 1], thumb[j - 1]);
    const wrap = { grip: [[0.8, 0.5, 0.15], [0.45, 0.75, -0.5], [0.15, 0.6, -0.8]], fist: [[0.75, 0.55, 0.1], [0.35, 0.8, -0.55], [0.05, 0.55, -0.85]] }[mode];
    if (wrap) {
      wrap.forEach(([cd, cp, ca], i) => {
        const b = rig.b(`finger1-${i + 1}.${s}`);
        const rd = b.tail.clone().sub(b.head).normalize();
        const td = R.handDir.clone().multiplyScalar(cd).add(R.palmN.clone().multiplyScalar(cp)).add(R.across.clone().multiplyScalar(ca)).normalize();
        world[`finger1-${i + 1}.${s}`] = qHand.clone().multiply(new Q().setFromUnitVectors(rd, td));
      });
    }
  }
}

/** a mão do app está apoiada numa superfície (chão ou topo de um retângulo do template)? */
function surfaceUnder(hand, tpl) {
  if (hand[1] >= 168) return true;
  for (const pr of tpl.props || []) {
    if (!pr.r) continue;
    const [x, y, w] = pr.r;
    if (hand[0] >= x - 2 && hand[0] <= x + w + 2 && hand[1] >= y - 8 && hand[1] <= y - 0.5) return true;
  }
  return false;
}

/** eixo da dobra de um membro de 2 segmentos (convenção de cross(u1,u2)), com padrão para o membro esticado */
function hinge(u1, u2, def) {
  const a = u1.clone().normalize(), b = u2.clone().normalize();
  const c = new V3().crossVectors(a, b);
  const d = def.clone().sub(a.clone().multiplyScalar(def.dot(a)));
  if (d.lengthSq() < 1e-6) d.set(0, 1, 0).sub(a.clone().multiplyScalar(a.y));
  d.normalize();
  const m = c.length();
  if (m > 0.35) return c.normalize();
  return c.add(d.multiplyScalar(0.35 - m)).normalize();
}

export { E };
export const ease = (k) => E.ease(E.clamp01(k));
