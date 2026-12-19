import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createWorld } from './world.js';
import { OVERVIEW, VIEWS, EXTRA_VIEW } from './layout.js';
import { createEnvironment } from './environment.js';

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export class CampusScene {
  constructor({
    container,
    labelsRoot,
    onSelect = () => {},
    onHover = () => {},
    onCameraChange = () => {},
    onReady = () => {},
  }) {
    this.container = container;
    this.labelsRoot = labelsRoot;
    this.onSelect = onSelect;
    this.onHover = onHover;
    this.onCameraChange = onCameraChange;
    this.onReady = onReady;

    this.selectedId = null;
    this.hoveredId = null;
    this.labels = [];
    this.labelEls = [];
    this.tween = null;
    this.clock = new THREE.Clock();
    this._readyFrames = 0;
    this._readySent = false;
    this._cameraNotifyTimer = 0;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'scene-canvas';
    this.renderer.domElement.setAttribute('aria-label', '山东第一医科大学泰安长城路校区三维数字孪生场景');
    container.appendChild(this.renderer.domElement);

    // graceful context loss message
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      container.classList.add('webgl-lost');
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      container.classList.remove('webgl-lost');
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1b22);
    this.scene.fog = new THREE.Fog(0xdcd3c2, 750, 4600);

    this.camera = new THREE.PerspectiveCamera(40, 1, 5, 12000);
    this.camera.position.set(...OVERVIEW.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.55;
    this.controls.zoomSpeed = 0.85;
    this.controls.panSpeed = 0.75;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 85;
    this.controls.maxDistance = 1600;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = 1.47;
    this.controls.autoRotateSpeed = 0.3;
    this.controls.update();
    this.controls.addEventListener('start', () => {
      if (this.tween) this.cancelTween();
    });

    // PBR reflections from a neutral studio environment
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      const envScene = new RoomEnvironment();
      this._envRT = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = this._envRT.texture;
      this.scene.environmentIntensity = 0.3;
      envScene.dispose?.();
      pmrem.dispose();
    } catch (e) {
      console.warn('env map skipped', e);
    }

    // lights
    this.hemi = new THREE.HemisphereLight(0xc9e0f2, 0x79755f, 1.0);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffe3bb, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -820;
    this.sun.shadow.camera.right = 820;
    this.sun.shadow.camera.top = 760;
    this.sun.shadow.camera.bottom = -760;
    this.sun.shadow.camera.near = 50;
    this.sun.shadow.camera.far = 3400;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.55;
    this.scene.add(this.sun);
    this.sun.target.position.set(70, 0, -20);
    this.scene.add(this.sun.target);

    // world
    this.world = createWorld(this.scene, this.renderer);
    this.ctx = this.world.ctx;

    // 官方平面图“叠合对照”图层：地图与三维模型使用同一套坐标换算（见 layout.js 的 MAP_META）
    {
      const mapTex = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}assets/campus-map-overlay.png`);
      mapTex.colorSpace = THREE.SRGBColorSpace;
      mapTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      mapTex.magFilter = THREE.LinearFilter;
      mapTex.minFilter = THREE.LinearMipmapLinearFilter;
      this.mapOverlay = new THREE.Mesh(
        new THREE.PlaneGeometry(1300, 665),
        new THREE.MeshBasicMaterial({
          map: mapTex, transparent: true, opacity: 0.86, depthWrite: false,
          toneMapped: false, side: THREE.DoubleSide,
        }),
      );
      this.mapOverlay.rotation.x = -Math.PI / 2;
      this.mapOverlay.position.set(70, 0.28, -2.5);
      this.mapOverlay.renderOrder = 2;
      this.mapOverlay.visible = false;
      this.mapOverlay.name = 'map-overlay';
      this.scene.add(this.mapOverlay);
    }

    // initial environment
    this.hour = 16.35;
    this.env = createEnvironment(this.hour);
    this.applyEnvironment();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._pointerDown = null;
    this._hoverDirty = false;
    this._lastHoverEvent = null;

    this._bindEvents();
    this.resize();
    this._observeResize();

    this.animate = this.animate.bind(this);
    this.renderer.setAnimationLoop(this.animate);
  }

  /* --------------------------------------------------------------- */
  /*  environment                                                    */
  /* --------------------------------------------------------------- */

  applyEnvironment() {
    const env = this.env;
    this.scene.fog.color.copy(env.fogColor);
    this.scene.fog.near = env.fogNear;
    this.scene.fog.far = env.fogFar;
    this.hemi.color.copy(env.hemiSky);
    this.hemi.groundColor.copy(env.hemiGround);
    this.hemi.intensity = env.hemiIntensity;
    this.sun.color.copy(env.lightColor);
    this.sun.intensity = env.lightIntensity;
    this.sun.position.copy(env.lightDir).multiplyScalar(1450);
    this.sun.position.x += 70;
    this.sun.position.z += -20;
    this.sun.target.position.set(70, 0, -20);
    this.renderer.toneMappingExposure = env.exposure;
    this.scene.environmentIntensity = env.envIntensity;
    // world.update uses env each frame, so uniforms update automatically
    this.scene.traverse(() => {});
  }

  setTime(hour) {
    this.hour = clamp(hour, 6, 22);
    this.env = createEnvironment(this.hour);
    this.applyEnvironment();
    return this.env;
  }

  /* --------------------------------------------------------------- */
  /*  labels                                                         */
  /* --------------------------------------------------------------- */

  setLabels(labels) {
    this.labels = labels;
    this.labelsRoot.innerHTML = '';
    this.labelEls = labels.map((l) => {
      const clickable = !!l.clickable;
      const el = document.createElement(clickable ? 'button' : 'div');
      if (clickable) {
        el.type = 'button';
        el.setAttribute('aria-label', `查看${l.text}详情`);
        el.dataset.id = l.id;
      }
      el.className = `map-label map-label--${l.kind}${clickable ? ' is-clickable' : ''}`;
      if (l.cat) el.dataset.cat = l.cat;
      const dot = document.createElement('span');
      dot.className = 'map-label__dot';
      el.appendChild(dot);
      const text = document.createElement('span');
      text.className = 'map-label__text';
      text.textContent = l.text;
      el.appendChild(text);
      if (l.sub) {
        const sub = document.createElement('span');
        sub.className = 'map-label__sub';
        sub.textContent = l.sub;
        el.appendChild(sub);
      }
      el.style.display = 'none';
      this.labelsRoot.appendChild(el);
      return { el, def: l };
    });

    this.labelsRoot.onclick = (e) => {
      const btn = e.target.closest?.('.map-label[data-id]');
      if (!btn) return;
      e.stopPropagation();
      this.onSelect(btn.dataset.id);
    };
    this.labelsRoot.onpointerover = (e) => {
      const btn = e.target.closest?.('.map-label[data-id]');
      this.labelsRoot.classList.toggle('is-hover-label', !!btn);
    };
    this._updateLabelVisibility(0);
  }

  setSelected(id) {
    this.selectedId = id;
    for (const { el, def } of this.labelEls) {
      el.classList.toggle('is-selected', !!id && def.id === id);
    }
  }

  _updateLabelVisibility(cameraDistance) {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const v = new THREE.Vector3();
    const camPos = this.camera.position;
    const mobile = window.innerWidth <= 980;
    const marginX = window.innerWidth <= 720 ? 42 : 110;
    const marginTop = mobile ? 150 : 96;
    const marginBottom = 78;

    for (const { el, def } of this.labelEls) {
      v.set(def.x, def.y, def.z);
      const dist = Math.hypot(camPos.x - def.x, camPos.y - def.y, camPos.z - def.z);
      v.project(this.camera);
      const onScreen = v.z > -1 && v.z < 1 && v.x > -1.08 && v.x < 1.08 && v.y > -1.08 && v.y < 1.08;
      const selected = def.id && def.id === this.selectedId;
      let show = onScreen && (dist <= def.maxDist || selected || !def.maxDist);
      if (def.kind === 'mountain') show = onScreen;
      if (!onScreen) show = false;
      // hide minor labels when camera is far (tier-based)
      if (def.tier && def.tier > 1 && cameraDistance > def.farDistance && !selected) show = false;
      if (!show) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      const x = clamp((v.x * 0.5 + 0.5) * width, marginX, width - marginX);
      const y = clamp((-v.y * 0.5 + 0.5) * height, marginTop, height - marginBottom);
      el.style.display = '';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.zIndex = String(Math.round((1 - v.z) * 500) + (selected ? 1000 : 0));
    }
  }

  /* --------------------------------------------------------------- */
  /*  camera                                                         */
  /* --------------------------------------------------------------- */

  flyTo(position, target, { duration = 1800 } = {}) {
    this.controls.autoRotate = false;
    this.tween = {
      elapsed: 0,
      duration: Math.max(0.2, duration / 1000),
      fromPos: this.camera.position.clone(),
      toPos: new THREE.Vector3(...position),
      fromTarget: this.controls.target.clone(),
      toTarget: new THREE.Vector3(...target),
    };
  }

  cancelTween() {
    this.tween = null;
  }

  flyToView(id, opts = {}) {
    const v = VIEWS[id] || EXTRA_VIEW[id];
    if (!v) return false;
    this.flyTo(v.camera, v.target, { duration: opts.duration ?? 1900 });
    return true;
  }

  resetView({ duration = 1700 } = {}) {
    this.controls.autoRotate = false;
    this.flyTo(OVERVIEW.position, OVERVIEW.target, { duration });
  }

  zoomBy(factor) {
    const target = this.controls.target.clone();
    const dir = this.camera.position.clone().sub(target);
    const dist = clamp(dir.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    dir.setLength(dist);
    this.flyTo([target.x + dir.x, target.y + dir.y, target.z + dir.z], [target.x, target.y, target.z], {
      duration: 520,
    });
  }

  flyNorth({ duration = 1500 } = {}) {
    this.controls.autoRotate = false;
    this.flyTo([0, 560, 950], [-20, 0, -20], { duration });
  }

  setAutoRotate(enabled) {
    if (enabled) this.cancelTween();
    this.controls.autoRotate = !!enabled;
  }

  setOverviewImmediate() {
    this.camera.position.set(...OVERVIEW.position);
    this.controls.target.set(...OVERVIEW.target);
    this.controls.update();
  }

  /* --------------------------------------------------------------- */
  /*  layers & overlay                                               */
  /* --------------------------------------------------------------- */

  setLayer(name, visible) {
    if (name === 'overlay') {
      this.ctx.groups.overlay.visible = !!visible;
      return;
    }
    if (name === 'map') {
      if (this.mapOverlay) this.mapOverlay.visible = !!visible;
      return;
    }
    const g = this.ctx.groups[name];
    if (g) g.visible = !!visible;
  }

  setOverlay(enabled) {
    this.ctx.groups.overlay.visible = !!enabled;
  }

  setBuildingsPickable(enabled) {
    this._pickEnabled = !!enabled;
  }

  /* --------------------------------------------------------------- */
  /*  events                                                         */
  /* --------------------------------------------------------------- */

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this._pointerDown = { x: e.clientX, y: e.clientY, t: performance.now() };
      dom.style.cursor = 'grabbing';
    });
    dom.addEventListener('pointerup', (e) => {
      dom.style.cursor = this.hoveredId ? 'pointer' : 'grab';
      const pd = this._pointerDown;
      this._pointerDown = null;
      if (!pd) return;
      const moved = Math.hypot(e.clientX - pd.x, e.clientY - pd.y);
      if (moved > 6 || performance.now() - pd.t > 650) return;
      if (e.button !== 0) return;
      this._pick(e.clientX, e.clientY, true);
    });
    dom.addEventListener('pointermove', (e) => {
      if (this._pointerDown) return;
      this._lastHoverEvent = { clientX: e.clientX, clientY: e.clientY };
      this._hoverDirty = true;
    });
    dom.addEventListener('pointerleave', () => {
      if (this.hoveredId) {
        this.hoveredId = null;
        dom.style.cursor = 'grab';
        this.onHover(null, 0, 0);
      }
    });
    dom.addEventListener('wheel', () => {
      if (this.tween) this.cancelTween();
    }, { passive: true });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _pick(clientX, clientY, isClick = false) {
    if (this._pickEnabled === false) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.ctx.interactive, true);
    let id = null;
    if (hits.length) {
      let obj = hits[0].object;
      while (obj && !obj.userData.landmarkId) obj = obj.parent;
      if (obj && obj.userData.landmarkId) id = obj.userData.landmarkId;
    }
    const dom = this.renderer.domElement;
    if (isClick) {
      if (id) this.onSelect(id);
      return;
    }
    if (id !== this.hoveredId) {
      this.hoveredId = id;
      dom.style.cursor = id ? 'pointer' : 'grab';
      this.onHover(id, clientX, clientY);
    } else if (id) {
      this.onHover(id, clientX, clientY);
    }
  }

  /* --------------------------------------------------------------- */
  /*  resize & loop                                                  */
  /* --------------------------------------------------------------- */

  _observeResize() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    if (window.ResizeObserver) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.container);
    }
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  animate() {
    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, rawDt);
    const tweenDt = Math.min(0.25, rawDt);
    const elapsed = this.clock.elapsedTime;

    if (this.tween) {
      this.tween.elapsed += tweenDt;
      const k = easeInOutCubic(Math.min(1, this.tween.elapsed / this.tween.duration));
      this.camera.position.lerpVectors(this.tween.fromPos, this.tween.toPos, k);
      this.controls.target.lerpVectors(this.tween.fromTarget, this.tween.toTarget, k);
      if (this.tween.elapsed >= this.tween.duration) this.tween = null;
    }
    this.controls.update();

    // clamp pan target to campus environs
    this.controls.target.x = clamp(this.controls.target.x, -780, 760);
    this.controls.target.z = clamp(this.controls.target.z, -520, 520);
    this.controls.target.y = clamp(this.controls.target.y, 0, 60);

    if (this._hoverDirty && this._lastHoverEvent) {
      this._hoverDirty = false;
      this._pick(this._lastHoverEvent.clientX, this._lastHoverEvent.clientY, false);
    }

    this.world.update(elapsed, dt, this.env);

    const camDist = this.camera.position.distanceTo(this.controls.target);
    this._updateLabelVisibility(camDist);
    this._updateShadowFrustum();

    this.renderer.render(this.scene, this.camera);

    this._cameraNotifyTimer -= dt;
    if (this._cameraNotifyTimer <= 0) {
      this._cameraNotifyTimer = 0.12;
      const dx = this.camera.position.x - this.controls.target.x;
      const dz = this.camera.position.z - this.controls.target.z;
      const azimuth = (Math.atan2(dx, -dz) * 180) / Math.PI;
      this.onCameraChange({
        azimuth,
        distance: camDist,
        target: this.controls.target,
        hour: this.hour,
      });
    }

    if (!this._readySent) {
      this._readyFrames++;
      if (this._readyFrames >= 3) {
        this._readySent = true;
        this.onReady();
      }
    }
  }

  _updateShadowFrustum() {
    // keep directional shadow target stable around campus center (map-referenced layout)
    this.sun.target.position.set(70, 0, -20);
    this.sun.target.updateMatrixWorld();
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this._onResize);
    this._ro?.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
  }
}

export { VIEWS, EXTRA_VIEW, OVERVIEW };
