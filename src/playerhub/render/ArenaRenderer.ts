/**
 * Three.js arena: a lit circular stage with two fighters. It only renders;
 * the combat engine owns all game state. Created lazily by the Arena and
 * Training screens and fully disposed when they close.
 */
import * as THREE from 'three';
import type { Match } from '../combat/types';
import type { FighterVisual } from './placeholderFighter';
import { QUALITY, type QualityLevel, type QualitySettings } from './quality';

export class ArenaRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  private container: HTMLElement;
  private quality: QualitySettings;
  private fighters: [FighterVisual | null, FighterVisual | null] = [null, null];
  private disposables: { dispose(): void }[] = [];
  private key: THREE.DirectionalLight;
  private resizeObserver: ResizeObserver;
  private camX = 0;

  constructor(container: HTMLElement, level: QualityLevel) {
    this.container = container;
    this.quality = QUALITY[level];
    this.renderer = new THREE.WebGLRenderer({ antialias: this.quality.antialias, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.pixelRatioCap));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';

    this.scene.background = new THREE.Color('#120a24');
    this.scene.fog = new THREE.Fog('#120a24', 14, 30);

    // Lighting: soft fill, a shadow-casting key light, and two coloured rim lights.
    this.scene.add(new THREE.HemisphereLight('#c4b5fd', '#1e1b4b', 0.9));
    this.key = new THREE.DirectionalLight('#ffffff', 2.2);
    this.key.position.set(3, 8, 6);
    this.key.castShadow = this.quality.shadows;
    this.key.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
    const sc = this.key.shadow.camera;
    sc.left = -7;
    sc.right = 7;
    sc.top = 7;
    sc.bottom = -3;
    this.scene.add(this.key);
    const rimA = new THREE.PointLight('#ef4444', 18, 18);
    rimA.position.set(-6, 4, -3);
    const rimB = new THREE.PointLight('#8b5cf6', 18, 18);
    rimB.position.set(6, 4, -3);
    this.scene.add(rimA, rimB);

    this.buildStage();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  private buildStage(): void {
    const d = this.quality.geometryDetail * 3;
    const track = <T extends { dispose(): void }>(x: T) => {
      this.disposables.push(x);
      return x;
    };
    const platform = new THREE.Mesh(
      track(new THREE.CylinderGeometry(6.5, 7, 0.5, d)),
      track(new THREE.MeshStandardMaterial({ color: '#2a1f4a', roughness: 0.35, metalness: 0.3 })),
    );
    platform.position.y = -0.25;
    platform.receiveShadow = true;
    this.scene.add(platform);

    const ringMat = track(new THREE.MeshStandardMaterial({ color: '#facc15', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.8 }));
    for (const r of [6.45, 3.2]) {
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.04, 6, d)), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.01;
      this.scene.add(ring);
    }
    const lane = new THREE.Mesh(track(new THREE.PlaneGeometry(10, 1.6)), track(new THREE.MeshStandardMaterial({ color: '#3b2a6b', roughness: 0.6 })));
    lane.rotation.x = -Math.PI / 2;
    lane.position.y = 0.005;
    lane.receiveShadow = true;
    this.scene.add(lane);

    // Light pillars around the arena.
    const pillarGeo = track(new THREE.BoxGeometry(0.25, 5, 0.25));
    const pillarMat = track(new THREE.MeshStandardMaterial({ color: '#1e1b4b', emissive: new THREE.Color('#7c3aed'), emissiveIntensity: 0.6 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(Math.cos(a) * 9, 2.5, Math.sin(a) * 9 - 2);
      this.scene.add(p);
    }
  }

  setFighter(index: 0 | 1, visual: FighterVisual): void {
    const old = this.fighters[index];
    if (old) {
      this.scene.remove(old.root);
      old.dispose();
    }
    this.fighters[index] = visual;
    visual.root.position.set(index === 0 ? -1.5 : 1.5, 0, 0);
    visual.root.rotation.y = index === 0 ? 0 : Math.PI;
    this.scene.add(visual.root);
  }

  /** Copy engine state onto the 3D scene. */
  sync(match: Match, time: number): void {
    match.fighters.forEach((f, i) => {
      const v = this.fighters[i];
      if (!v) return;
      v.root.position.x = f.x;
      v.root.rotation.y = f.facing === 1 ? 0 : Math.PI;
      v.update(f.state, f.stateFrame, f.move?.spec.id ?? null, time);
    });
    const [a, b] = match.fighters;
    const mid = (a.x + b.x) / 2;
    const spread = Math.abs(a.x - b.x);
    this.camX += (mid - this.camX) * 0.1;
    const dist = 6.5 + spread * 0.6;
    this.camera.position.set(this.camX, 2.2, dist);
    this.camera.lookAt(this.camX, 1.05, 0);
  }

  /** Slow orbit for preview screens. */
  orbit(time: number): void {
    for (const [i, v] of this.fighters.entries()) v?.update(i === 0 ? 'idle' : 'idle', 0, null, time);
    const t = time / 6000;
    this.camera.position.set(Math.sin(t) * 7, 2.4, Math.cos(t) * 7);
    this.camera.lookAt(0, 1.05, 0);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  setQuality(level: QualityLevel): void {
    this.quality = QUALITY[level];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.pixelRatioCap));
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.key.castShadow = this.quality.shadows;
    this.resize();
  }

  get qualityLevel(): QualityLevel {
    return this.quality.level;
  }

  resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 52 : 38; // wider lens in portrait
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.resizeObserver.disconnect();
    this.fighters.forEach((f) => f?.dispose());
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
