// 3D view with three.js: parts, fastenings, exploded view and export.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { everyShapes } from '../core/model.js';

/** One part as a group: mesh + edges. */
function partGroup(d, cat, lineMaterial) {
  const pos = [], nor = [], strokeLine = [];
  for (const v of d.surfaces) {
    for (let i = 1; i < v.pts.length - 1; i++) for (const p of [v.pts[0], v.pts[i], v.pts[i + 1]]) { pos.push(...p); nor.push(...v.n); }
    for (let i = 0; i < v.pts.length; i++) strokeLine.push(...v.pts[i], ...v.pts[(i + 1) % v.pts.length]);
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (d.round && d.U) {
    // round timber: cylinder along the axis, as long as the part, diameter = the smallest size of the section
    const as = new THREE.Vector3(...d.U).normalize(), P = [...d.lower, ...d.upper].map((q) => new THREE.Vector3(...q));
    const k = P.map((q) => q.dot(as)), k0 = Math.min(...k), k1 = Math.max(...k);
    const m = P.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / P.length);
    const c = m.clone().add(as.clone().multiplyScalar((k0 + k1) / 2 - m.dot(as)));
    geo.dispose();
    geo = new THREE.CylinderGeometry(Math.min(d.t, d.w) / 2, Math.min(d.t, d.w) / 2, k1 - k0, 24);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), as));
    geo.translate(c.x, c.y, c.z);
    strokeLine.length = 0;
  }
  const colour = new THREE.Color(d.kind === 'cladding' ? d.colour : d.colour ?? cat.colour(d.group));
  const hsl = {}; colour.getHSL(hsl);
  colour.setHSL(hsl.h, hsl.s, hsl.l * (0.94 + (((d.pos ?? 0) * 37) % 10) / 100));
  // see-through cladding (glass, multiwall sheet): d.seeThrough = opacity 0…1
  const seeThrough = d.kind === 'cladding' && d.seeThrough != null;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colour, roughness: seeThrough ? 0.2 : 0.85, metalness: 0, ...(seeThrough ? { transparent: true, opacity: d.seeThrough, depthWrite: false } : {}) }));
  mesh.castShadow = !seeThrough; mesh.receiveShadow = true;
  mesh.name = `${d.pos}_${d.name}`;
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(strokeLine, 3));
  const group = new THREE.Group();
  group.add(mesh, new THREE.LineSegments(lg, lineMaterial));
  group.name = mesh.name;
  return group;
}

const edges = () => new THREE.LineBasicMaterial({ color: 0x3b2f22, transparent: true, opacity: 0.45 });
const PICKED = 0xd2491f;

export class Viewer {
  constructor(el) {
    this.el = el;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;   // turning the view moves no shadow: `needsUpdate` wherever parts or light change
    this.renderer.domElement.addEventListener('webglcontextrestored', () => { this.renderer.shadowMap.needsUpdate = true; this.render(); });
    el.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 10, 50000);
    this.camera.up.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.addEventListener('change', () => this.render());

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.6));
    const zon = new THREE.DirectionalLight(0xffffff, 2.2);
    zon.position.set(-2500, -3500, 5000);
    zon.castShadow = true;
    zon.shadow.mapSize.set(2048, 2048);
    Object.assign(zon.shadow.camera, { left: -2500, right: 2500, top: 2500, bottom: -2500, near: 100, far: 15000 });
    this.scene.add(zon);
    this.sun = zon;
    const fill = new THREE.DirectionalLight(0xffffff, 0.6);
    fill.position.set(3000, 2000, 1500);
    this.scene.add(fill);

    this.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShadowMaterial({ opacity: 0.18 }));
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
    this.grid = null;

    this.model = new THREE.Group();
    this.fix = new THREE.Group();
    this.scene.add(this.model, this.fix);
    this.explode = 0;
    this.showFix = true;
    this.designId = null;
    /** result whose model is on screen @type {any} */
    this.final = null;
    /** called after every drawn image (handles over the model) @type {(() => void) | null} */
    this.onRender = null;

    /** the picture is out of date */ this.stale = false;
    this.width = 0; this.height = 0;
    new ResizeObserver(() => { this.resize(); this.flush(); }).observe(el);   // comes after the frame: an empty canvas would show
    this.resize();
    const loop = () => { this.controls.update(); this.flush(); requestAnimationFrame(loop); };
    loop();
  }

  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    if (w === this.width && h === this.height) return;
    this.width = w; this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.unseen && this.el.clientWidth && this.final) this.fitting(this.final); // as it is now, not as it was chosen
    this.render();
  }

  /** The picture has to be drawn again: once, at the next frame, however many things change before it. */
  render() { this.stale = true; }

  draw() { this.stale = false; this.renderer.render(this.scene, this.camera); this.onRender?.(); }

  /** Draws now when something changed. */
  flush() { if (this.stale) this.draw(); }

  // ---------- picking ----------
  /** Parts under a point of the window, nearest first: indexes in everyShapes(). @returns {number[]} */
  pick(clientX, clientY) {
    this.flush();   // the places of the parts belong to the picture
    const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
    const hits = ray.intersectObjects(this.model.children.map((g) => g.children[0]), false).map((h) => h.object.parent);
    return [...new Set(hits)].filter((g) => !this.shapes[this.model.children.indexOf(g)].hole).map((g) => this.model.children.indexOf(g));
  }

  /** Lights up one part (outline through everything in front of it) and, softer, the parts that are the same. */
  highlight(one, same) {
    this.picked = { one, same };
    this.marks?.removeFromParent(); this.marks?.geometry.dispose(); this.marks = null;
    this.model.children.forEach((g, i) => {
      const m = g.children[0].material;
      m.emissive.set(i === one || same.includes(i) ? PICKED : 0); m.emissiveIntensity = i === one ? 0.55 : 0.16;
    });
    const g = this.model.children[one];
    if (g) {
      this.marks = new THREE.LineSegments(g.children[1].geometry.clone(), new THREE.LineBasicMaterial({ color: PICKED, depthTest: false }));
      this.marks.renderOrder = 10; this.marks.position.copy(g.position);
      this.scene.add(this.marks);
    }
    this.render();
  }

  /** Runs fn on the model without highlight (export, image). @template T @param {() => T} fn @returns {T} */
  plain(fn) {
    const p = this.picked ?? { one: -1, same: [] };
    this.highlight(-1, []);
    try { return fn(); } finally { this.highlight(p.one, p.same); }
  }

  /** Point in the model → pixels in the view. @param {number[]} p */
  toScreen(p) {
    this.camera.updateMatrixWorld();   // the camera can have moved since the last picture
    const v = new THREE.Vector3(...p).project(this.camera);
    return [((v.x + 1) / 2) * this.el.clientWidth, ((1 - v.y) / 2) * this.el.clientHeight];
  }

  /** Is the low side of the model nearer to the camera than the high side, along this axis? @param {number} axis */
  lowSideNear(axis) { return this.camera.position.getComponent(axis) < this.controls.target.getComponent(axis); }

  /** Turns the view (keyboard): radians to the right and up; zoom > 1 = closer. */
  turn(right, up, zoom = 1) {
    const v = this.camera.position.clone().sub(this.controls.target), s = new THREE.Spherical().setFromVector3(new THREE.Vector3(v.x, v.z, -v.y));
    s.theta += right; s.phi = Math.min(Math.PI - 0.05, Math.max(0.05, s.phi - up)); s.radius /= zoom;
    v.setFromSpherical(s);
    this.camera.position.copy(this.controls.target).add(new THREE.Vector3(v.x, -v.z, v.y));
    this.controls.update(); this.render();
  }

  /** Small pictures of models, each as a data URL. @param {any[][]} models list of parts per picture @param {any} cat */
  pictures(models, cat, w = 224, h = 160) {
    const camera = new THREE.PerspectiveCamera(32, w / h, 10, 50000); camera.up.set(0, 0, 1);
    const hide = [this.model, this.fix, this.floor, this.grid, this.marks].filter((o) => o?.visible);
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ratio = this.renderer.getPixelRatio();
    hide.forEach((o) => { o.visible = false; });
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false);
    const out = models.map((shapes) => {
      const g = new THREE.Group(), line = edges();
      for (const d of shapes) g.add(partGroup(d, cat, line));
      const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
      camera.position.copy(c).addScaledVector(new THREE.Vector3(0.85, -1.25, 0.75).normalize(), size / (2 * Math.tan((camera.fov * Math.PI) / 360)) * 1.02);
      camera.lookAt(c);
      this.scene.add(g);
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(this.scene, camera);
      const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, w, h); ctx.drawImage(this.renderer.domElement, 0, 0);
      g.removeFromParent(); g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      return canvas.toDataURL('image/png');
    });
    hide.forEach((o) => { o.visible = true; });
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setPixelRatio(ratio); this.width = 0; this.resize();
    return out;
  }

  show(res) {
    // empty (rejected) configuration: the previous model of this design stays, the app shows a message
    if (!res.model.parts.length && this.final?.design.id === res.design.id) { this.render(); return; }
    this.final = res.model.parts.length ? res : null;
    for (const g of [this.model, this.fix]) {
      g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      g.clear();
    }
    this.renderer.shadowMap.needsUpdate = true;   // also without parts: no shadow of the previous design
    if (!res.model.parts.length) { this.render(); return; }
    const { min, max } = res.limits;
    this.centreOf = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const strokeLineMat = edges();
    /** @type {any[]} parts in the order of model.children */
    this.shapes = everyShapes(res.model);
    for (const d of this.shapes) {   // timber, hardware and cladding
      const group = partGroup(d, res.cat, strokeLineMat);
      group.userData.direction = new THREE.Vector3(...d.middle).sub(this.centreOf);
      this.model.add(group);
    }
    const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.7, roughness: 0.35 });
    const boltHead = new THREE.MeshStandardMaterial({ color: 0x7c8790, metalness: 0.7, roughness: 0.35 });
    const Y = new THREE.Vector3(0, 1, 0);
    for (const b of res.model.fastening) {
      const dir = new THREE.Vector3(...b.dir);
      const q = new THREE.Quaternion().setFromUnitVectors(Y, dir);
      const r = b.d / 2;
      const steelMaterial = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b.L, 10), steel);
      steelMaterial.quaternion.copy(q);
      steelMaterial.position.set(...b.pos).addScaledVector(dir, b.L / 2 - (b.kind === 'bolt' ? 0 : 0));
      this.fix.add(steelMaterial);
      const headR = b.kind === 'bolt' ? b.d * 1.25 : b.d;
      const head = new THREE.Mesh(new THREE.CylinderGeometry(headR, headR, b.kind === 'bolt' ? 5 : 1.5, 16), boltHead);
      head.quaternion.copy(q);
      head.position.set(...b.pos).addScaledVector(dir, b.kind === 'bolt' ? -2.5 : -0.5);
      this.fix.add(head);
    }
    // chains
    const chainRefMat = new THREE.MeshStandardMaterial({ color: 0x6f7880, metalness: 0.8, roughness: 0.4 });
    for (const k of res.model.chains ?? []) for (let i = 1; i < k.length; i++) {
      const a = new THREE.Vector3(...k[i - 1]), c = new THREE.Vector3(...k[i]);
      const length = a.distanceTo(c);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, length, 8), chainRefMat);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize());
      m.position.copy(a).add(c).multiplyScalar(0.5); m.userData.chain = true;
      this.fix.add(m);
    }
    // the shadow reaches over the whole model: up to 2.5 m from the middle as it was, larger buildings a wider light
    const k = Math.max(1, Math.hypot(Math.max(-min[0], max[0]), Math.max(-min[1], max[1]), max[2]) / 2500), sc = this.sun.shadow.camera;
    this.sun.position.set(-2500, -3500, 5000).multiplyScalar(k);
    Object.assign(sc, { left: -2500 * k, right: 2500 * k, top: 2500 * k, bottom: -2500 * k, far: 15000 * k }); sc.updateProjectionMatrix();
    // floor
    const R = Math.hypot(max[0] - min[0], max[1] - min[1]) * 0.9;
    this.floor.scale.setScalar(R);
    this.floor.position.set(this.centreOf.x, this.centreOf.y, min[2] - 0.5);
    if (this.grid) { this.scene.remove(this.grid); this.grid.geometry.dispose(); }
    const step = 100, n = Math.ceil((2 * R) / step);
    this.grid = new THREE.GridHelper(n * step, n, 0xbbbbbb, 0xdddddd);
    this.grid.rotation.x = Math.PI / 2;
    this.grid.material.transparent = true; this.grid.material.opacity = matchMedia('(prefers-color-scheme: dark)').matches ? 0.08 : 0.35;
    this.grid.position.set(this.centreOf.x, this.centreOf.y, min[2] - 1);
    this.scene.add(this.grid);

    if (this.picked) this.highlight(-1, []);   // the app picks again: numbers can have moved
    if (this.designId !== res.design.id) { this.designId = res.design.id; this.fitting(res); }
    this.setExplode(this.explode);
  }

  fitting(res) {
    if (!res.model.parts.length) res = this.final ?? res;   // rejected setting: view of the model shown last
    if (!res.model.parts.length) return;
    /** chosen while another part of the page was open: the camera goes by the shape of the picture, known when it shows */
    this.unseen = !this.el.clientWidth;
    const { min, max } = res.limits;
    const diag = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
    const dist = (diag / (2 * Math.tan((this.camera.fov * Math.PI) / 360))) * 1.15 / Math.min(1, this.camera.aspect);
    const r = (res.design.eyeLevel ? new THREE.Vector3(0.6, -1.25, 0.05) : new THREE.Vector3(0.85, -1.25, 0.75)).normalize();
    this.camera.position.copy(this.centreOf).addScaledVector(r, dist);
    this.controls.target.copy(this.centreOf);
    this.controls.update();
    this.render();
  }

  setExplode(f) {
    this.explode = f;
    for (const g of this.model.children) g.position.copy(g.userData.direction).multiplyScalar(f * 0.9);
    if (this.marks) this.marks.position.copy(this.model.children[this.picked.one].position);
    this.fix.visible = this.showFix && f === 0;
    this.renderer.shadowMap.needsUpdate = true;
    this.render();
  }

  /** The meshes of the model as it is put together, without screws and bolts, for augmented reality (app/common/arstage.js). */
  shown() {
    const parts = this.model.children.map((g) => ({ geometry: g.children[0].geometry, material: g.children[0].material }));
    return [...parts, ...this.fix.children.filter((m) => m.userData.chain).map((m) => { m.updateMatrix(); return { geometry: m.geometry, material: m.material, matrix: m.matrix }; })];
  }

  setFastening(on) { this.showFix = on; this.setExplode(this.explode); }

  _exportGroup() { return this.plain(() => this._copy()); }

  _copy() {
    const root = new THREE.Group();
    const m = this.model.clone(true);
    m.children.forEach((g) => { g.position.set(0, 0, 0); g.children[0].material = g.children[0].material.clone(); });
    root.add(m);
    if (this.showFix) root.add(this.fix.clone(true));
    root.rotation.x = -Math.PI / 2; // glTF/OBJ: Y up
    root.scale.setScalar(0.001); // metres
    root.updateMatrixWorld(true);
    return root;
  }

  async exportGLB() {
    const data = await new GLTFExporter().parseAsync(this._exportGroup(), { binary: true });
    return new Blob([data], { type: 'model/gltf-binary' });
  }

  exportOBJ() {
    return new Blob([new OBJExporter().parse(this._exportGroup())], { type: 'text/plain' });
  }

  png() { return this.plain(() => { this.flush(); return this.renderer.domElement.toDataURL('image/png'); }); }
}
