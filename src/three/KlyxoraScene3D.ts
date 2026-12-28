import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getTheme, type ThemeDef, type WorldArchetype } from '../data/themes.ts';

// Pre-allocated scratch objects to guarantee zero allocations inside the render loop.
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _color = new THREE.Color();
const _bgTarget = new THREE.Color();
const _primaryTarget = new THREE.Color();
const _secondaryTarget = new THREE.Color();
const _upAxis = new THREE.Vector3(0, 1, 0);

interface ParticleSeed {
  x: number;
  y: number;
  z: number;
  speedY: number;
  speedRot: number;
  phase: number;
  scale: number;
  tint: number;
}

function createMicroBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 2.5;
      const v = 90 + Math.floor(Math.random() * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, r, r);
    }
    ctx.strokeStyle = 'rgba(220,220,220,0.18)';
    ctx.lineWidth = 1;
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Subzero|ANGLE.*SwiftShader/i.test(renderer);
  } catch {
    return false;
  }
}

export class KlyxoraScene3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget;
  private fog: THREE.FogExp2;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private orbitLight: THREE.PointLight;
  private heroGroups: Record<WorldArchetype, THREE.Group>;
  private activeWorld: WorldArchetype = 'prism';
  private primaryMat: THREE.MeshStandardMaterial;
  private secondaryMat: THREE.MeshStandardMaterial;
  private hullMat: THREE.MeshStandardMaterial;
  private glassMat: THREE.MeshPhysicalMaterial;
  private bumpTex: THREE.CanvasTexture;
  private particles: THREE.InstancedMesh;
  private particleSeeds: ParticleSeed[] = [];
  private particleCount = 190;
  private floorGrid: THREE.GridHelper;
  private pulseRing: THREE.Mesh;
  private pulseProgress = 2;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private isSoftwareGl = false;
  private reducedMotion = false;
  private potatoMode = false;
  private paused = false;
  private disposed = false;
  private rafId = 0;
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastTime = performance.now();
  private elapsed = 0;
  private resizeObserver: ResizeObserver;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerDownBound: () => void;
  private onVisibilityBound: () => void;

  constructor(container: HTMLElement, initialThemeId = 'carbon') {
    this.container = container;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(container.clientWidth || window.innerWidth, 320);
    const height = Math.max(container.clientHeight || window.innerHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    const gl = this.renderer.getContext();
    this.isSoftwareGl = detectSoftwareGl(gl);

    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.setAttribute('data-testid', 'klyxora-3d-canvas');
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const theme = getTheme(initialThemeId);
    _bgTarget.set(theme.bg);
    _primaryTarget.set(theme.primary);
    _secondaryTarget.set(theme.secondary);
    this.activeWorld = theme.world;

    this.scene = new THREE.Scene();
    this.scene.background = _bgTarget.clone();
    this.fog = new THREE.FogExp2(theme.bg, 0.032);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    this.camera.position.set(0, 2.6, 13.5);
    this.camera.lookAt(0, 0.5, 0);

    // Studio PBR environment reflections via RoomEnvironment
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.72;

    // Warm/cool 3-point lighting contrast
    this.hemiLight = new THREE.HemisphereLight(0xa5b4fc, 0x18181b, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 2.1);
    this.keyLight.position.set(9, 14, 10);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 40;
      const d = 14;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(theme.secondary, 1.25);
    this.rimLight.position.set(-10, 6, -8);
    this.scene.add(this.rimLight);

    this.orbitLight = new THREE.PointLight(theme.primary, 18, 28, 2);
    this.orbitLight.position.set(0, 3, 5);
    this.scene.add(this.orbitLight);

    // Shared procedural PBR materials
    this.bumpTex = createMicroBumpTexture();
    this.hullMat = new THREE.MeshStandardMaterial({
      color: 0x1e1e26,
      roughness: 0.72,
      metalness: 0.35,
      bumpMap: this.bumpTex,
      bumpScale: 0.04,
    });
    this.primaryMat = new THREE.MeshStandardMaterial({
      color: theme.primary,
      emissive: theme.primary,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.78,
    });
    this.secondaryMat = new THREE.MeshStandardMaterial({
      color: theme.secondary,
      emissive: theme.secondary,
      emissiveIntensity: 0.38,
      roughness: 0.34,
      metalness: 0.55,
    });
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.55,
    });

    // Subtle spatial horizon grid
    this.floorGrid = new THREE.GridHelper(64, 48, theme.primary, theme.secondary);
    this.floorGrid.position.y = -4.2;
    const gridMats = Array.isArray(this.floorGrid.material)
      ? this.floorGrid.material
      : [this.floorGrid.material];
    gridMats.forEach((m, idx) => {
      m.transparent = true;
      m.opacity = idx === 0 ? 0.24 : 0.08;
      m.depthWrite = false;
    });
    this.scene.add(this.floorGrid);

    // Interactive pulse ripple ring
    const ringGeo = new THREE.RingGeometry(0.9, 1.08, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: theme.secondary,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.pulseRing = new THREE.Mesh(ringGeo, ringMat);
    this.pulseRing.position.y = -4.16;
    this.scene.add(this.pulseRing);

    // Build all 7 composite procedural 3D hero worlds (3-12 parts each)
    this.heroGroups = {
      prism: this.buildPrismWorld(),
      cyber: this.buildCyberWorld(),
      voxel: this.buildVoxelWorld(),
      cosmos: this.buildCosmosWorld(),
      alpine: this.buildAlpineWorld(),
      ocean: this.buildOceanWorld(),
      sakura: this.buildSakuraWorld(),
    };

    (Object.keys(this.heroGroups) as WorldArchetype[]).forEach((key) => {
      const grp = this.heroGroups[key];
      const active = key === this.activeWorld;
      grp.visible = active;
      grp.scale.setScalar(active ? 1 : 0.01);
      this.scene.add(grp);
    });

    // GPU-instanced 3D atmospheric motes
    const moteGeo = new THREE.OctahedronGeometry(0.11, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.65,
      emissive: theme.primary,
      emissiveIntensity: 0.35,
    });
    this.particles = new THREE.InstancedMesh(moteGeo, moteMat, this.particleCount);
    this.particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.particleCount; i++) {
      const seed: ParticleSeed = {
        x: (Math.random() - 0.5) * 34,
        y: (Math.random() - 0.5) * 16,
        z: -16 + Math.random() * 24,
        speedY: 0.15 + Math.random() * 0.45,
        speedRot: 0.3 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        scale: 0.45 + Math.random() * 1.15,
        tint: i % 3,
      };
      this.particleSeeds.push(seed);
      _color.set(seed.tint === 0 ? theme.primary : seed.tint === 1 ? theme.secondary : '#f8fafc');
      this.particles.setColorAt(i, _color);
    }
    this.updateParticles(0);
    this.particles.computeBoundingSphere();
    this.scene.add(this.particles);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.onPointerMoveBound = (e: PointerEvent) => {
      this.pointerX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      this.pointerY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    this.onPointerDownBound = () => {
      this.triggerBurst();
    };
    this.onVisibilityBound = () => {
      this.paused = document.hidden;
      if (!this.paused && !this.disposed) {
        this.lastTime = performance.now();
        this.scheduleNextFrame();
      }
    };

    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('pointerdown', this.onPointerDownBound, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityBound);

    this.renderFrame();
    this.scheduleNextFrame();
  }

  // 1. PRISM CORE: Multi-part beveled core + dual tilted gyro rings + satellite nodes + base dais
  private buildPrismWorld(): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.42, 6), this.hullMat);
    base.position.y = -3.8;
    const baseRim = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.07, 12, 6), this.primaryMat);
    baseRim.rotation.x = Math.PI / 2;
    baseRim.position.y = -3.56;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), this.primaryMat);
    core.position.y = 0.6;
    const glassShell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 0), this.glassMat);
    glassShell.position.y = 0.6;
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.08, 14, 48), this.secondaryMat);
    ringA.position.y = 0.6;
    ringA.rotation.set(0.55, 0.3, 0.15);
    ringA.name = 'spin-a';
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.055, 12, 56), this.primaryMat);
    ringB.position.y = 0.6;
    ringB.rotation.set(-0.6, -0.45, 0.4);
    ringB.name = 'spin-b';
    const shardGeo = new THREE.OctahedronGeometry(0.36, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const shard = new THREE.Mesh(shardGeo, i % 2 === 0 ? this.secondaryMat : this.primaryMat);
      shard.position.set(Math.cos(a) * 5.3, Math.sin(a * 2) * 1.1 + 0.6, Math.sin(a) * 3.1 - 1.5);
      shard.name = `bob-${i}`;
      g.add(shard);
    }
    g.add(base, baseRim, core, glassShell, ringA, ringB);
    return g;
  }

  // 2. CYBER CITY: Composite skyline towers, neon rooftop beacons, overhead gantry ring
  private buildCyberWorld(): THREE.Group {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 10), this.hullMat);
    deck.position.set(0, -3.9, -4.5);
    g.add(deck);
    const towerSpecs = [
      { x: -6.5, z: -5.5, w: 1.5, h: 5.5, m: this.hullMat },
      { x: -4.2, z: -4.2, w: 1.2, h: 3.9, m: this.hullMat },
      { x: -1.8, z: -6.0, w: 2.0, h: 7.4, m: this.hullMat },
      { x: 1.9, z: -5.8, w: 1.7, h: 6.4, m: this.hullMat },
      { x: 4.5, z: -4.4, w: 1.3, h: 4.6, m: this.hullMat },
      { x: 6.8, z: -5.6, w: 1.5, h: 5.8, m: this.hullMat },
    ];
    towerSpecs.forEach((s, i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.w), s.m);
      b.position.set(s.x, -3.7 + s.h / 2, s.z);
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(s.w + 0.14, 0.14, s.w + 0.14),
        i % 2 === 0 ? this.primaryMat : this.secondaryMat
      );
      cap.position.set(s.x, -3.7 + s.h + 0.08, s.z);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.1, 8), this.secondaryMat);
      spire.position.set(s.x, -3.7 + s.h + 0.65, s.z);
      g.add(b, cap, spire);
    });
    const portal = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.14, 14, 48), this.primaryMat);
    portal.position.set(0, 1.0, -2.5);
    portal.name = 'spin-a';
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.06, 12, 40), this.secondaryMat);
    innerRing.position.set(0, 1.0, -2.5);
    innerRing.name = 'spin-b';
    g.add(portal, innerRing);
    return g;
  }

  // 3. VOXEL ISLAND: Floating stepped island, voxel trees, hovering diamond blocks
  private buildVoxelWorld(): THREE.Group {
    const g = new THREE.Group();
    const layers = [
      { y: -1.8, w: 5.6, h: 0.7, mat: this.primaryMat },
      { y: -2.55, w: 4.4, h: 0.85, mat: this.hullMat },
      { y: -3.3, w: 2.9, h: 0.75, mat: this.hullMat },
      { y: -3.95, w: 1.5, h: 0.65, mat: this.secondaryMat },
    ];
    layers.forEach((l) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(l.w, l.h, l.w), l.mat);
      m.position.y = l.y;
      g.add(m);
    });
    // Two voxel trees on top
    const treePos = [
      { x: -1.5, z: -0.6 },
      { x: 1.6, z: -0.9 },
    ];
    treePos.forEach((p, idx) => {
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 0.45), this.hullMat);
      trunk.position.set(p.x, -0.75, p.z);
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.25, 1.5),
        idx === 0 ? this.secondaryMat : this.primaryMat
      );
      leaf.position.set(p.x, 0.55, p.z);
      g.add(trunk, leaf);
    });
    // Orbiting voxel blocks
    const cubeGeo = new THREE.BoxGeometry(0.65, 0.65, 0.65);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const c = new THREE.Mesh(cubeGeo, i % 2 === 0 ? this.primaryMat : this.secondaryMat);
      c.position.set(Math.cos(a) * 4.5, 1.2 + (i % 2) * 0.8, Math.sin(a) * 2.5);
      c.name = `bob-${i}`;
      g.add(c);
    }
    return g;
  }

  // 4. COSMOS: Ringed planet + tilted halo + orbiting moonlets + star beacon
  private buildCosmosWorld(): THREE.Group {
    const g = new THREE.Group();
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2.25, 32, 24), this.hullMat);
    planet.position.set(0, 0.8, -2.5);
    const band = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.08, 10, 48), this.primaryMat);
    band.position.copy(planet.position);
    band.rotation.x = Math.PI * 0.48;
    const disk = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.24, 8, 64), this.secondaryMat);
    disk.position.copy(planet.position);
    disk.rotation.set(1.22, 0.35, -0.18);
    disk.name = 'spin-a';
    const outerDisk = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.06, 8, 64), this.primaryMat);
    outerDisk.position.copy(planet.position);
    outerDisk.rotation.set(1.22, 0.35, -0.18);
    outerDisk.name = 'spin-b';
    const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), this.primaryMat);
    moon.position.set(4.8, 2.2, -0.6);
    moon.name = 'bob-0';
    const moon2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), this.secondaryMat);
    moon2.position.set(-4.6, -0.4, -0.9);
    moon2.name = 'bob-1';
    g.add(planet, band, disk, outerDisk, moon, moon2);
    return g;
  }

  // 5. ALPINE: Sculpted low-poly mountain range + glowing summit beacon + pine silhouettes
  private buildAlpineWorld(): THREE.Group {
    const g = new THREE.Group();
    const peaks = [
      { x: -5.4, z: -5.2, r: 2.9, h: 5.8, m: this.hullMat },
      { x: -2.0, z: -4.4, r: 2.5, h: 4.9, m: this.hullMat },
      { x: 0.4, z: -6.2, r: 3.4, h: 7.4, m: this.hullMat },
      { x: 3.4, z: -4.6, r: 2.6, h: 5.2, m: this.hullMat },
      { x: 6.1, z: -5.6, r: 2.8, h: 5.9, m: this.hullMat },
    ];
    peaks.forEach((p, i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 6), p.m);
      m.position.set(p.x, -3.9 + p.h / 2, p.z);
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(p.r * 0.34, p.h * 0.34, 6),
        i === 2 ? this.secondaryMat : this.primaryMat
      );
      cap.position.set(p.x, -3.9 + p.h * 0.83, p.z);
      g.add(m, cap);
    });
    const auroraArc = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.12, 12, 56, Math.PI),
      this.secondaryMat
    );
    auroraArc.position.set(0, 0.2, -3.8);
    auroraArc.name = 'bob-0';
    g.add(auroraArc);
    return g;
  }

  // 6. OCEAN: Bioluminescent floating coral arches + pearl sphere + undulating ring
  private buildOceanWorld(): THREE.Group {
    const g = new THREE.Group();
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(1.45, 28, 22), this.glassMat);
    pearl.position.set(0, 0.8, -1.2);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 16), this.secondaryMat);
    core.position.copy(pearl.position);
    const arch1 = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.14, 14, 48, Math.PI * 1.35),
      this.primaryMat
    );
    arch1.position.set(0, -1.0, -2.0);
    arch1.rotation.z = -0.35;
    arch1.name = 'spin-a';
    const arch2 = new THREE.Mesh(
      new THREE.TorusGeometry(4.5, 0.08, 12, 52),
      this.secondaryMat
    );
    arch2.position.set(0, -1.2, -2.0);
    arch2.rotation.x = Math.PI * 0.42;
    arch2.name = 'spin-b';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.28 + (i % 2) * 0.14, 16, 12), this.glassMat);
      bubble.position.set(Math.cos(a) * 4.2, -0.4 + i * 0.55, Math.sin(a) * 2.2 - 1.5);
      bubble.name = `bob-${i}`;
      g.add(bubble);
    }
    g.add(pearl, core, arch1, arch2);
    return g;
  }

  // 7. SAKURA: Sculpted Torii gate silhouette + floating glowing lantern orbs
  private buildSakuraWorld(): THREE.Group {
    const g = new THREE.Group();
    const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 5.4, 14), this.primaryMat);
    leftPillar.position.set(-2.5, -1.2, -3.0);
    const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 5.4, 14), this.primaryMat);
    rightPillar.position.set(2.5, -1.2, -3.0);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.42, 0.6), this.primaryMat);
    topBeam.position.set(0, 1.55, -3.0);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 0.72), this.hullMat);
    topCap.position.set(0, 1.85, -3.0);
    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.24, 0.42), this.secondaryMat);
    subBeam.position.set(0, 0.55, -3.0);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(2.3, 36), this.secondaryMat);
    moon.position.set(0, 1.4, -5.8);
    g.add(leftPillar, rightPillar, topBeam, topCap, subBeam, moon);
    for (let i = 0; i < 4; i++) {
      const lantern = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.42, 6, 12), this.secondaryMat);
      lantern.position.set(-3.8 + i * 2.53, -0.4 + (i % 2) * 0.9, -1.6);
      lantern.name = `bob-${i}`;
      g.add(lantern);
    }
    return g;
  }

  public setTheme(themeId: string): void {
    const theme: ThemeDef = getTheme(themeId);
    _bgTarget.set(theme.bg);
    _primaryTarget.set(theme.primary);
    _secondaryTarget.set(theme.secondary);
    this.activeWorld = theme.world;
    this.triggerBurst();
    for (let i = 0; i < this.particleCount; i++) {
      const tint = this.particleSeeds[i].tint;
      _color.set(tint === 0 ? theme.primary : tint === 1 ? theme.secondary : '#f8fafc');
      this.particles.setColorAt(i, _color);
    }
    if (this.particles.instanceColor) this.particles.instanceColor.needsUpdate = true;
    const gridMats = Array.isArray(this.floorGrid.material)
      ? this.floorGrid.material
      : [this.floorGrid.material];
    gridMats.forEach((m, idx) => {
      if (m instanceof THREE.LineBasicMaterial) {
        m.color.set(idx === 0 ? theme.primary : theme.secondary);
      }
    });
  }

  public setPotatoMode(enabled: boolean): void {
    this.potatoMode = enabled;
    this.particles.visible = !enabled;
  }

  public triggerBurst(): void {
    this.pulseProgress = 0;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth || window.innerWidth, 320);
    const h = Math.max(this.container.clientHeight || window.innerHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderFrame();
  }

  private updateParticles(t: number): void {
    for (let i = 0; i < this.particleCount; i++) {
      const s = this.particleSeeds[i];
      const y = ((s.y + t * s.speedY + 9) % 18) - 9;
      const x = s.x + Math.sin(t * 0.45 + s.phase) * 0.85;
      _vec3.set(x, y, s.z);
      _euler.set(t * s.speedRot, t * s.speedRot * 0.7 + s.phase, 0);
      _quat.setFromEuler(_euler);
      const pulse = 0.82 + 0.28 * Math.sin(t * 1.8 + s.phase);
      _scale.setScalar(s.scale * pulse);
      _mat4.compose(_vec3, _quat, _scale);
      this.particles.setMatrixAt(i, _mat4);
    }
    this.particles.instanceMatrix.needsUpdate = true;
  }

  private step(dt: number): void {
    const motionScale = this.reducedMotion ? 0.12 : this.potatoMode ? 0.4 : 1;
    this.elapsed += dt * motionScale;
    const t = this.elapsed;

    // Frame-rate-independent exponential damping for smooth theme color morphs
    const kColor = 1 - Math.exp(-3.6 * dt);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_bgTarget, kColor);
      this.fog.color.copy(this.scene.background);
    }
    this.primaryMat.color.lerp(_primaryTarget, kColor);
    this.primaryMat.emissive.lerp(_primaryTarget, kColor);
    this.secondaryMat.color.lerp(_secondaryTarget, kColor);
    this.secondaryMat.emissive.lerp(_secondaryTarget, kColor);
    this.rimLight.color.lerp(_secondaryTarget, kColor);
    this.orbitLight.color.lerp(_primaryTarget, kColor);
    const moteMat = this.particles.material;
    if (moteMat instanceof THREE.MeshStandardMaterial) {
      moteMat.emissive.lerp(_primaryTarget, kColor);
    }

    // Smooth camera parallax
    const kCam = 1 - Math.exp(-4.0 * dt);
    this.smoothPointerX = THREE.MathUtils.lerp(this.smoothPointerX, this.pointerX, kCam);
    this.smoothPointerY = THREE.MathUtils.lerp(this.smoothPointerY, this.pointerY, kCam);
    this.camera.position.x = this.smoothPointerX * 1.9 + Math.sin(t * 0.22) * 0.65;
    this.camera.position.y = 2.4 - this.smoothPointerY * 0.9 + Math.cos(t * 0.18) * 0.35;
    this.camera.lookAt(0, 0.35, -1.5);

    // Orbit point light around the hero sculpture
    this.orbitLight.position.set(Math.cos(t * 0.65) * 6.5, 2.8 + Math.sin(t * 0.9) * 1.1, Math.sin(t * 0.65) * 4.5 + 2);

    // Smooth cross-scale morph between theme 3D worlds
    const kWorld = 1 - Math.exp(-5.0 * dt);
    (Object.keys(this.heroGroups) as WorldArchetype[]).forEach((key) => {
      const grp = this.heroGroups[key];
      const targetS = key === this.activeWorld ? 1 : 0.001;
      const nextS = THREE.MathUtils.lerp(grp.scale.x, targetS, kWorld);
      grp.scale.setScalar(nextS);
      grp.visible = nextS > 0.025;
      if (grp.visible) {
        grp.rotation.y = Math.sin(t * 0.35) * 0.28 + this.smoothPointerX * 0.22;
        grp.position.y = Math.sin(t * 0.55) * 0.2;
        grp.children.forEach((child, idx) => {
          if (child.name === 'spin-a') {
            child.rotateOnAxis(_upAxis, dt * 0.48 * motionScale);
          } else if (child.name === 'spin-b') {
            child.rotation.z -= dt * 0.36 * motionScale;
          } else if (child.name.startsWith('bob-')) {
            child.position.y += Math.sin(t * 1.3 + idx) * dt * 0.18 * motionScale;
          }
        });
      }
    });

    // Expanding pulse ripple on click / theme switch
    if (this.pulseProgress < 1) {
      this.pulseProgress = Math.min(1, this.pulseProgress + dt * 1.45);
      const ease = 1 - Math.pow(1 - this.pulseProgress, 3);
      this.pulseRing.scale.setScalar(0.8 + ease * 11.5);
      const rm = this.pulseRing.material;
      if (rm instanceof THREE.MeshBasicMaterial) {
        rm.color.copy(this.secondaryMat.color);
        rm.opacity = (1 - this.pulseProgress) * 0.65;
      }
    }

    if (!this.potatoMode) {
      this.updateParticles(t);
    }
  }

  private renderFrame(): void {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.paused) return;
    if (this.isSoftwareGl) {
      // Pace loop on software WebGL so UI clicks & Playwright never starve
      const t0 = performance.now();
      this.step(Math.min(0.05, Math.max(0.008, (t0 - this.lastTime) / 1000)));
      this.lastTime = t0;
      this.renderFrame();
      const renderMs = performance.now() - t0;
      this.timeoutId = setTimeout(() => {
        this.rafId = requestAnimationFrame(() => this.scheduleNextFrame());
      }, Math.min(120, Math.max(32, Math.round(renderMs * 0.8))));
    } else {
      this.rafId = requestAnimationFrame(() => {
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this.step(dt);
        this.renderFrame();
        this.scheduleNextFrame();
      });
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    if (this.timeoutId !== null) clearTimeout(this.timeoutId);
    this.resizeObserver.disconnect();
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerdown', this.onPointerDownBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.bumpTex.dispose();
    this.envTarget.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
