// Studio: renderer, soft lighting, shadow-catcher floor with contact shadow, camera framing, supersampled shots.
import * as THREE from 'three';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const BG = '#EEF1F6';

export class Studio {
  constructor(size = 600, ss = 2) {
    this.size = size; this.ss = ss;
    const W = size * ss;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1);
    r.setSize(W, W);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.12;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setClearColor(new THREE.Color(BG), 1);
    document.body.appendChild(r.domElement);
    this.renderer = r;

    const s = new THREE.Scene();
    s.background = new THREE.Color(BG);
    this.scene = s;
    this.camera = new THREE.PerspectiveCamera(24, 1, 5, 2000);

    // lights: soft sky + key (shadows) + fill + rim
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0xd8d0c8, 2.1);
    s.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4ea, 2.0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.35;
    key.shadow.radius = 6;
    key.shadow.blurSamples = 16;
    const sc = key.shadow.camera;
    sc.left = -140; sc.right = 140; sc.top = 140; sc.bottom = -140; sc.near = 10; sc.far = 800;
    s.add(key); s.add(key.target);
    this.key = key;
    const fill = new THREE.DirectionalLight(0xeef3ff, 1.05);
    s.add(fill); s.add(fill.target);
    this.fill = fill;
    const rim = new THREE.DirectionalLight(0xffffff, 1.1);
    s.add(rim); s.add(rim.target);
    this.rim = rim;

    // floor: shadow catcher + contact shadow
    const floorG = new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2);
    this.floor = new THREE.Mesh(floorG, new THREE.ShadowMaterial({ color: 0x1a2235, opacity: 0.16 }));
    this.floor.receiveShadow = true;
    s.add(this.floor);
    this.content = new THREE.Group();
    s.add(this.content);
    this._initContact();

    // post: GTAO for soft contact occlusion on the body
    const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(W, W, { type: THREE.HalfFloatType, samples: 4 }));
    comp.setPixelRatio(1);
    comp.setSize(W, W);
    comp.addPass(new RenderPass(s, this.camera));
    const ao = new GTAOPass(s, this.camera, W, W);
    ao.output = GTAOPass.OUTPUT.Default;
    ao.blendIntensity = 0.85;
    ao.updateGtaoMaterial({ radius: 6, distanceExponent: 1.4, thickness: 3, scale: 1, samples: 16, distanceFallOff: 1 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    comp.addPass(ao);
    comp.addPass(new OutputPass());
    this.composer = comp;
    this.ao = ao;

    // downscale canvas
    this.out = document.createElement('canvas');
    this.out.width = size; this.out.height = size;
  }

  _initContact() {
    // Contact shadow (blurred depth from below), as in three.js' contact-shadow technique.
    const S = 512;
    this.csW = 260; this.csD = 200; this.csH = 26;
    const group = new THREE.Group();
    const rt = new THREE.WebGLRenderTarget(S, S); rt.texture.generateMipmaps = false;
    const rtB = new THREE.WebGLRenderTarget(S, S); rtB.texture.generateMipmaps = false;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(this.csW, this.csD).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: rt.texture, transparent: true, opacity: 0.55, depthWrite: false }));
    plane.renderOrder = 1;
    plane.scale.y = -1;
    group.add(plane);
    const cam = new THREE.OrthographicCamera(-this.csW / 2, this.csW / 2, this.csD / 2, -this.csD / 2, 0, this.csH);
    cam.rotation.x = Math.PI / 2;
    group.add(cam);
    const depthMat = new THREE.MeshDepthMaterial();
    depthMat.userData.darkness = { value: 1.0 };
    depthMat.onBeforeCompile = (sh) => {
      sh.uniforms.darkness = depthMat.userData.darkness;
      sh.fragmentShader = '\nuniform float darkness;\n' + sh.fragmentShader.replace(
        'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
        'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );');
    };
    depthMat.depthTest = false; depthMat.depthWrite = false;
    const hb = new THREE.ShaderMaterial(HorizontalBlurShader); hb.depthTest = false;
    const vb = new THREE.ShaderMaterial(VerticalBlurShader); vb.depthTest = false;
    const blurPlane = new THREE.Mesh(new THREE.PlaneGeometry(this.csW, this.csD).rotateX(Math.PI / 2));
    blurPlane.visible = false;
    group.add(blurPlane);
    group.position.y = 0.05;
    this.scene.add(group);
    Object.assign(this, { csGroup: group, csRT: rt, csRTB: rtB, csPlane: plane, csCam: cam, csDepth: depthMat, csHB: hb, csVB: vb, csBlurPlane: blurPlane });
  }

  _blur(amount) {
    const { csBlurPlane: bp, csHB: hb, csVB: vb, csRT: rt, csRTB: rtB, csCam: cam, renderer: r } = this;
    bp.visible = true;
    bp.material = hb; hb.uniforms.tDiffuse.value = rt.texture; hb.uniforms.h.value = amount / 256;
    r.setRenderTarget(rtB); r.render(bp, cam);
    bp.material = vb; vb.uniforms.tDiffuse.value = rtB.texture; vb.uniforms.v.value = amount / 256;
    r.setRenderTarget(rt); r.render(bp, cam);
    bp.visible = false;
  }

  _renderContact(center) {
    const r = this.renderer, s = this.scene;
    this.csGroup.position.x = center.x; this.csGroup.position.z = center.z;
    const bg = s.background; s.background = null;
    const vis = [this.floor.visible, this.csPlane.visible];
    this.floor.visible = false; this.csPlane.visible = false;
    s.overrideMaterial = this.csDepth;
    const cc = r.getClearAlpha();
    r.setClearAlpha(0);
    r.setRenderTarget(this.csRT);
    r.clear();
    r.render(s, this.csCam);
    s.overrideMaterial = null;
    this._blur(2.2);
    this._blur(1.2);
    r.setRenderTarget(null);
    r.setClearAlpha(cc);
    s.background = bg;
    [this.floor.visible, this.csPlane.visible] = vis;
  }

  setContent(objs) {
    for (const c of [...this.content.children]) {
      this.content.remove(c);
      c.traverse?.((o) => { o.geometry?.dispose?.(); });
    }
    for (const o of objs) this.content.add(o);
  }

  /** camera direction from yaw (deg, 0 = from +Z i.e. the figure's right side; +90 = from the front) and pitch */
  dirOf(yaw, pitch) {
    const y = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180;
    return new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
  }

  /** frame a set of points (Float32Array xyz or Vector3[]) so they fill `fill` of the square */
  framePoints(pts, yaw, pitch, fill = 0.84, lift = 0.02) {
    const cam = this.camera;
    const dir = this.dirOf(yaw, pitch);
    const list = [];
    if (pts instanceof Float32Array) for (let i = 0; i < pts.length; i += 9) list.push(new THREE.Vector3(pts[i], pts[i + 1], pts[i + 2]));
    else list.push(...pts);
    const box = new THREE.Box3().setFromPoints(list);
    const target = box.getCenter(new THREE.Vector3());
    let D = box.getSize(new THREE.Vector3()).length() * 2.2;
    const v = new THREE.Vector3();
    for (let it = 0; it < 6; it++) {
      cam.position.copy(target).addScaledVector(dir, D);
      cam.lookAt(target);
      cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of list) { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      // recentre: move target in camera plane
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + lift;
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      const half = D * Math.tan((cam.fov * Math.PI) / 360);
      target.addScaledVector(right, cx * half).addScaledVector(up, cy * half);
      const ext = Math.max(x1 - x0, y1 - y0) / 2;
      D *= ext / fill;
    }
    cam.position.copy(target).addScaledVector(dir, D);
    cam.lookAt(target);
    cam.updateMatrixWorld();
    this.viewTarget = target.clone();
    this.viewDir = dir;
    this._placeLights(target, yaw);
  }

  frameBox(box, yaw, pitch) {
    const c = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) c.push(new THREE.Vector3(x, y, z));
    this.framePoints(c, yaw, pitch);
  }

  _placeLights(target, yaw) {
    const at = (yawOff, pitch, dist = 400) => target.clone().add(this.dirOf(yaw + yawOff, pitch).multiplyScalar(dist));
    this.key.position.copy(at(-38, 52)); this.key.target.position.copy(target);
    this.fill.position.copy(at(70, 18)); this.fill.target.position.copy(target);
    this.rim.position.copy(at(170, 35)); this.rim.target.position.copy(target);
    for (const l of [this.key, this.fill, this.rim]) l.target.updateMatrixWorld();
  }

  /** renderiza a cena (fundo opaco) no canvas do WebGL */
  renderToCanvas() {
    const r = this.renderer;
    this._renderContact(this.viewTarget || new THREE.Vector3());
    this.scene.background = this.bgIn || new THREE.Color(BG);
    r.setClearColor(this.scene.background, 1);
    this.composer.render();
  }
  /** reduz para `size` (com sobreposição 2D opcional) e codifica */
  encode(size, fmt = 'image/png', q = 0.92, overlay = null) {
    const c = this._enc || (this._enc = document.createElement('canvas'));
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.renderer.domElement, 0, 0, size, size);
    if (overlay) overlay(ctx, size);
    return c.toDataURL(fmt, q);
  }
  /** ajusta a cor de fundo de entrada para que, depois do tone mapping, o fundo saia exatamente BG */
  calibrate() {
    const want = new THREE.Color(BG); // linear
    const tgt = [want.r, want.g, want.b];
    let inp = tgt.slice();
    const px = new Uint8Array(4);
    const gl = this.renderer.getContext();
    const toL = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    for (let it = 0; it < 6; it++) {
      this.bgIn = new THREE.Color(inp[0], inp[1], inp[2]);
      this.setContent([]);
      this.renderToCanvas();
      gl.readPixels(2, 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const got = [toL(px[0]), toL(px[1]), toL(px[2])];
      inp = inp.map((v, i) => v * (tgt[i] / Math.max(1e-4, got[i])));
    }
    return Array.from(px.slice(0, 3));
  }

  /** render once and encode several outputs: [{size, fmt, q}] -> data URLs */
  shots(list, { transparent = false } = {}) {
    const r = this.renderer;
    this._renderContact(this.viewTarget || new THREE.Vector3());
    this.scene.background = transparent ? null : new THREE.Color(BG);
    r.setClearColor(new THREE.Color(BG), transparent ? 0 : 1);
    this.composer.render();
    return list.map(({ size, fmt, q }) => {
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (size < this.size) {
        // two-step downscale for quality
        ctx.drawImage(this.out.width === this.size ? (this._mid(r.domElement)) : r.domElement, 0, 0, size, size);
      } else ctx.drawImage(r.domElement, 0, 0, size, size);
      return c.toDataURL(fmt, q);
    });
  }
  _mid(src) {
    const ctx = this.out.getContext('2d');
    ctx.clearRect(0, 0, this.size, this.size);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, this.size, this.size);
    return this.out;
  }

  /** render and return a data URL of the downscaled image */
  shot(fmt = 'image/png', q = 0.9, { transparent = false } = {}) {
    const r = this.renderer;
    this._renderContact(this.viewTarget || new THREE.Vector3());
    this.scene.background = transparent ? null : new THREE.Color(BG);
    r.setClearColor(new THREE.Color(BG), transparent ? 0 : 1);
    this.composer.render();
    const ctx = this.out.getContext('2d');
    ctx.clearRect(0, 0, this.size, this.size);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(r.domElement, 0, 0, this.size, this.size);
    return this.out.toDataURL(fmt, q);
  }
}
