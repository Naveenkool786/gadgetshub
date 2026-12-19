/**
 * Placeholder fighter built from simple shapes, sized from the character's
 * height, build and proportions and coloured by the equipped costume.
 * Poses are simple procedural keyframes per combat state — a stand-in until
 * professionally animated GLB models replace it (see modelProvider.ts).
 */
import * as THREE from 'three';
import type { CharacterProfile, Costume } from '../characters/types';
import type { CombatState, MoveId } from '../combat/types';

export interface FighterVisual {
  root: THREE.Object3D;
  /** Called every rendered frame with the engine state. */
  update(state: CombatState, stateFrame: number, move: MoveId | null, time: number): void;
  dispose(): void;
}

const BUILD_WIDTH = { lean: 0.9, athletic: 1, muscular: 1.12, powerhouse: 1.3 } as const;

export function createPlaceholderFighter(profile: CharacterProfile, costume: Costume, detail = 12): FighterVisual {
  const a = profile.appearance;
  const scale = a.heightCm / 178;
  const width = BUILD_WIDTH[a.build] * a.proportions.shoulders;
  const limb = a.proportions.limbs;

  const mats: THREE.Material[] = [];
  const mat = (color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...opts });
    mats.push(m);
    return m;
  };
  const skin = mat(a.skin, { roughness: 0.7 });
  const primary = mat(costume.palette.primary);
  const secondary = mat(costume.palette.secondary);
  const accent = mat(costume.palette.accent, { emissive: new THREE.Color(costume.palette.accent), emissiveIntensity: 0.15 });
  const hairMat = mat(a.hair.color, { roughness: 0.8 });

  const geos: THREE.BufferGeometry[] = [];
  const capsule = (r: number, len: number) => {
    const g = new THREE.CapsuleGeometry(r, len, 4, detail);
    geos.push(g);
    return g;
  };
  const sphere = (r: number) => {
    const g = new THREE.SphereGeometry(r, detail, Math.max(6, detail / 2));
    geos.push(g);
    return g;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const x = new THREE.Mesh(g, m);
    x.castShadow = true;
    x.receiveShadow = true;
    return x;
  };

  const root = new THREE.Group();
  const body = new THREE.Group(); // everything that tilts (lean, knockdown)
  root.add(body);
  root.scale.setScalar(scale);

  // Hips & legs
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  body.add(hips);
  const pelvis = mesh(capsule(0.15 * width, 0.12), primary);
  pelvis.rotation.z = Math.PI / 2;
  hips.add(pelvis);
  const belt = mesh(new THREE.TorusGeometry(0.17 * width, 0.025, 6, detail * 2), accent);
  geos.push(belt.geometry);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.08;
  hips.add(belt);

  const makeLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(0.1 * width * side, 0, 0);
    hips.add(hip);
    const thigh = mesh(capsule(0.075 * width, 0.32 * limb), primary);
    thigh.position.y = -0.22 * limb;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.44 * limb;
    hip.add(knee);
    const shin = mesh(capsule(0.062 * width, 0.32 * limb), primary);
    shin.position.y = -0.2 * limb;
    knee.add(shin);
    const foot = mesh(capsule(0.05, 0.1), secondary);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.4 * limb, 0.05);
    knee.add(foot);
    return { hip, knee };
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  // Torso
  const chest = new THREE.Group();
  chest.position.y = 0.12;
  hips.add(chest);
  const torso = mesh(capsule(0.2 * width, 0.28), primary);
  torso.position.y = 0.26;
  torso.scale.set(1, 1, 0.75);
  chest.add(torso);
  const emblem = mesh(sphere(0.045), accent);
  emblem.position.set(0, 0.33, 0.15);
  chest.add(emblem);

  // Head
  const neck = new THREE.Group();
  neck.position.y = 0.56;
  chest.add(neck);
  const head = mesh(sphere(0.12 * a.proportions.head), skin);
  head.position.y = 0.1;
  head.scale.set(0.9, 1.05, 0.95);
  neck.add(head);
  const hair = buildHair(a.hair.style, hairMat, detail, geos);
  hair.position.y = 0.1;
  neck.add(hair);

  // Arms
  const makeArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.25 * width * side, 0.46, 0);
    chest.add(shoulder);
    const upper = mesh(capsule(0.06 * width, 0.24 * limb), secondary);
    upper.position.y = -0.16 * limb;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.32 * limb;
    shoulder.add(elbow);
    const fore = mesh(capsule(0.052 * width, 0.22 * limb), skin);
    fore.position.y = -0.14 * limb;
    elbow.add(fore);
    const fist = mesh(sphere(0.065 * width), secondary);
    fist.position.y = -0.3 * limb;
    elbow.add(fist);
    return { shoulder, elbow, fist };
  };
  const armL = makeArm(1); // lead arm (towards the opponent)
  const armR = makeArm(-1);

  // Fighters stand side-on to the camera and face +X; the arena rotates root.
  body.rotation.y = -Math.PI / 2;

  const rest = () => {
    body.position.set(0, 0, 0);
    body.rotation.set(0, -Math.PI / 2, 0);
    hips.position.y = 0.95;
    chest.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    for (const l of [legL, legR]) {
      l.hip.rotation.set(0, 0, 0);
      l.knee.rotation.set(0, 0, 0);
    }
    for (const arm of [armL, armR]) {
      arm.shoulder.rotation.set(0, 0, 0);
      arm.elbow.rotation.set(0, 0, 0);
    }
    accent.emissiveIntensity = 0.15;
  };

  const guard = () => {
    // Fists up in front of the chin.
    armL.shoulder.rotation.x = -1.2;
    armL.elbow.rotation.x = -1.6;
    armR.shoulder.rotation.x = -0.9;
    armR.elbow.rotation.x = -1.9;
    legL.hip.rotation.x = -0.25;
    legR.hip.rotation.x = 0.25;
    legL.knee.rotation.x = 0.2;
    legR.knee.rotation.x = 0.25;
  };

  const update = (state: CombatState, f: number, move: MoveId | null, time: number) => {
    rest();
    const t = time / 1000;
    switch (state) {
      case 'idle':
        guard();
        hips.position.y = 0.95 + Math.sin(t * 3) * 0.012;
        break;
      case 'walking':
      case 'running': {
        guard();
        const speed = state === 'running' ? 12 : 7;
        const swing = state === 'running' ? 0.8 : 0.45;
        legL.hip.rotation.x = Math.sin(t * speed) * swing;
        legR.hip.rotation.x = -Math.sin(t * speed) * swing;
        legL.knee.rotation.x = Math.max(0, -Math.sin(t * speed)) * swing;
        legR.knee.rotation.x = Math.max(0, Math.sin(t * speed)) * swing;
        chest.rotation.x = state === 'running' ? 0.25 : 0.05;
        break;
      }
      case 'attacking':
      case 'special': {
        guard();
        const p = Math.min(1, f / 8); // extend over ~8 frames
        if (move === 'kick') {
          legL.hip.rotation.x = -1.5 * p;
          legL.knee.rotation.x = 0.4 * (1 - p);
          chest.rotation.x = -0.25 * p;
        } else if (state === 'special') {
          armL.shoulder.rotation.x = -1.55 * p;
          armR.shoulder.rotation.x = -1.55 * p;
          armL.elbow.rotation.x = 0;
          armR.elbow.rotation.x = 0;
          accent.emissiveIntensity = 0.15 + 1.6 * p;
          chest.rotation.x = 0.15 * p;
        } else {
          const arm = move === 'cross' ? armR : armL;
          arm.shoulder.rotation.x = -1.55 * p;
          arm.elbow.rotation.x = -1.6 * (1 - p);
          chest.rotation.y = (move === 'cross' ? -0.5 : 0.25) * p;
        }
        break;
      }
      case 'blocking':
        guard();
        armL.shoulder.rotation.x = -1.6;
        armR.shoulder.rotation.x = -1.5;
        armL.elbow.rotation.x = -2.1;
        armR.elbow.rotation.x = -2.1;
        chest.rotation.x = 0.2;
        hips.position.y = 0.9;
        break;
      case 'dodging':
        guard();
        chest.rotation.x = -0.45;
        hips.position.y = 0.85;
        break;
      case 'hit':
        guard();
        chest.rotation.x = -0.4;
        neck.rotation.x = -0.4;
        break;
      case 'knockdown':
        body.rotation.z = -Math.PI / 2;
        body.position.y = 0.15;
        armL.shoulder.rotation.x = -2.5;
        break;
      case 'getting-up':
        body.rotation.z = -Math.PI / 2 + (Math.min(1, f / 30) * Math.PI) / 2;
        body.position.y = 0.15 * (1 - Math.min(1, f / 30));
        break;
      case 'victory':
        armL.shoulder.rotation.x = -3;
        armL.elbow.rotation.x = -0.2;
        hips.position.y = 0.95 + Math.abs(Math.sin(t * 4)) * 0.05;
        break;
      case 'defeat':
        hips.position.y = 0.6;
        legL.hip.rotation.x = -1.2;
        legL.knee.rotation.x = 1.6;
        legR.hip.rotation.x = 0.4;
        legR.knee.rotation.x = 1.8;
        chest.rotation.x = 0.6;
        neck.rotation.x = 0.5;
        break;
    }
  };

  update('idle', 0, null, 0);
  return {
    root,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

function buildHair(style: CharacterProfile['appearance']['hair']['style'], m: THREE.Material, detail: number, geos: THREE.BufferGeometry[]): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    g.add(mesh);
  };
  const cap = () => add(new THREE.SphereGeometry(0.125, detail, detail / 2, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.02, -0.005, 0.95, 1, 1);
  switch (style) {
    case 'buzz':
      add(new THREE.SphereGeometry(0.122, detail, detail / 2, 0, Math.PI * 2, 0, Math.PI / 2.3), 0, 0.02, 0);
      break;
    case 'short':
      cap();
      break;
    case 'curls':
      cap();
      for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.045, 6, 4), Math.cos(i) * 0.09, 0.09 + (i % 2) * 0.02, Math.sin(i) * 0.06);
      break;
    case 'mohawk':
      add(new THREE.BoxGeometry(0.035, 0.09, 0.22), 0, 0.14, -0.01);
      break;
    case 'bun':
      cap();
      add(new THREE.SphereGeometry(0.055, detail, detail / 2), 0, 0.15, -0.08);
      break;
    case 'ponytail':
      cap();
      add(new THREE.CapsuleGeometry(0.035, 0.2, 3, 6), 0, -0.05, -0.13);
      break;
    case 'braids':
      cap();
      add(new THREE.CapsuleGeometry(0.025, 0.25, 3, 6), 0.06, -0.12, -0.09);
      add(new THREE.CapsuleGeometry(0.025, 0.25, 3, 6), -0.06, -0.12, -0.09);
      break;
    case 'long':
      cap();
      add(new THREE.CapsuleGeometry(0.11, 0.18, 4, detail), 0, -0.1, -0.06, 1, 1, 0.5);
      break;
  }
  return g;
}
