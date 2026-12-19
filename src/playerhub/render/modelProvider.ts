/**
 * Loads a character's 3D representation on demand (never at startup).
 *
 * - Characters whose model status is 'placeholder' (all of them today) get
 *   the procedural placeholder body.
 * - Once professional GLB files are delivered and status is set to 'ready',
 *   the GLTF path loads the low- or high-detail file for the current quality,
 *   caches it, clones it per fighter and plays the clip mapped to each combat
 *   state. GLTFLoader itself is only downloaded when the first real model is
 *   needed.
 */
import * as THREE from 'three';
import type { AnimationKey, CharacterProfile, Costume } from '../characters/types';
import type { CombatState } from '../combat/types';
import { createPlaceholderFighter, type FighterVisual } from './placeholderFighter';
import type { QualitySettings } from './quality';

export interface ModelProvider {
  load(profile: CharacterProfile, costume: Costume, quality: QualitySettings): Promise<FighterVisual>;
}

export const placeholderProvider: ModelProvider = {
  async load(profile, costume, quality) {
    return createPlaceholderFighter(profile, costume, quality.geometryDetail);
  },
};

const STATE_CLIP: Record<CombatState, AnimationKey> = {
  idle: 'idle',
  walking: 'walk',
  running: 'run',
  attacking: 'punch',
  blocking: 'block',
  dodging: 'dodge',
  hit: 'hit',
  knockdown: 'knockdown',
  'getting-up': 'getUp',
  special: 'special',
  victory: 'victory',
  defeat: 'defeat',
};

type GltfLike = { scene: THREE.Object3D; animations: THREE.AnimationClip[] };
const cache = new Map<string, Promise<GltfLike>>();

async function loadGltf(url: string): Promise<GltfLike> {
  let p = cache.get(url);
  if (!p) {
    p = import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(url));
    cache.set(url, p);
  }
  return p;
}

export const gltfProvider: ModelProvider = {
  async load(profile, costume, quality) {
    if (profile.model.status !== 'ready') return placeholderProvider.load(profile, costume, quality);
    const url = quality.modelLod === 'high' ? profile.model.high : profile.model.low;
    let gltf: GltfLike;
    try {
      gltf = await loadGltf(url);
    } catch {
      return placeholderProvider.load(profile, costume, quality);
    }
    const { clone } = await import('three/examples/jsm/utils/SkeletonUtils.js');
    const root = clone(gltf.scene);
    root.scale.setScalar(profile.model.scale);
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map<string, THREE.AnimationAction>();
    for (const [key, clipName] of Object.entries(profile.model.animations)) {
      const clip = THREE.AnimationClip.findByName(gltf.animations, clipName);
      if (clip) actions.set(key, mixer.clipAction(clip));
    }
    let current: THREE.AnimationAction | undefined;
    let last = 0;
    return {
      root,
      update(state, _frame, move, time) {
        const key = state === 'attacking' && move === 'kick' ? 'kick' : STATE_CLIP[state];
        const next = actions.get(key) ?? actions.get('idle');
        if (next && next !== current) {
          next.reset().fadeIn(0.12).play();
          current?.fadeOut(0.12);
          current = next;
        }
        mixer.update(last ? (time - last) / 1000 : 0);
        last = time;
      },
      dispose() {
        mixer.stopAllAction();
      },
    };
  },
};

/** Default provider: real models when ready, placeholders otherwise. */
export const modelProvider = gltfProvider;
