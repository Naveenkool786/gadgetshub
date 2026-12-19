/**
 * Graphics quality presets, device detection and a frame-rate monitor that
 * steps quality down automatically on slow devices. No Three.js import, so
 * it is unit-testable in Node.
 */

export type QualityLevel = 'low' | 'medium' | 'high';
export type QualityPreference = 'auto' | QualityLevel;

export interface QualitySettings {
  level: QualityLevel;
  /** Cap on devicePixelRatio (rendering cost grows with its square). */
  pixelRatioCap: number;
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: number;
  /** Which model variant to load once real GLB models exist. */
  modelLod: 'low' | 'high';
  /** Segment count for placeholder geometry. */
  geometryDetail: number;
}

export const QUALITY: Record<QualityLevel, QualitySettings> = {
  low: { level: 'low', pixelRatioCap: 1, antialias: false, shadows: false, shadowMapSize: 512, modelLod: 'low', geometryDetail: 8 },
  medium: { level: 'medium', pixelRatioCap: 1.5, antialias: true, shadows: true, shadowMapSize: 1024, modelLod: 'low', geometryDetail: 12 },
  high: { level: 'high', pixelRatioCap: 2, antialias: true, shadows: true, shadowMapSize: 2048, modelLod: 'high', geometryDetail: 20 },
};

export interface DeviceInfo {
  coarsePointer: boolean;
  screenWidth: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

/** Conservative first guess; the FPS monitor corrects it at runtime. */
export function detectQuality(d: DeviceInfo): QualityLevel {
  const lowMemory = d.deviceMemory !== undefined && d.deviceMemory <= 2;
  const fewCores = d.hardwareConcurrency !== undefined && d.hardwareConcurrency <= 4;
  if (lowMemory || (d.coarsePointer && fewCores)) return 'low';
  if (d.coarsePointer || d.screenWidth < 900) return 'medium';
  return 'high';
}

export function lowerQuality(level: QualityLevel): QualityLevel {
  return level === 'high' ? 'medium' : 'low';
}

/**
 * Rolling frame-rate monitor. Reports `downgrade` once the average stays
 * below the threshold for `sustain` consecutive windows.
 */
export class FpsMonitor {
  private times: number[] = [];
  private slowWindows = 0;
  private readonly windowSize: number;
  private readonly threshold: number;
  private readonly sustain: number;
  fps = 60;

  constructor(windowSize = 60, threshold = 40, sustain = 3) {
    this.windowSize = windowSize;
    this.threshold = threshold;
    this.sustain = sustain;
  }

  /** Record one frame's duration in ms. */
  frame(dtMs: number): { fps: number; downgrade: boolean } {
    this.times.push(dtMs);
    if (this.times.length < this.windowSize) return { fps: this.fps, downgrade: false };
    const avg = this.times.reduce((a, b) => a + b, 0) / this.times.length;
    this.times = [];
    this.fps = avg > 0 ? 1000 / avg : 60;
    this.slowWindows = this.fps < this.threshold ? this.slowWindows + 1 : 0;
    const downgrade = this.slowWindows >= this.sustain;
    if (downgrade) this.slowWindows = 0;
    return { fps: this.fps, downgrade };
  }
}

const KEY = 'gadgetshub.graphics';

export function loadQualityPreference(): QualityPreference {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'low' || v === 'medium' || v === 'high' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveQualityPreference(p: QualityPreference): void {
  try {
    localStorage.setItem(KEY, p);
  } catch {
    // ignore
  }
}

export function resolveQuality(pref: QualityPreference): QualityLevel {
  if (pref !== 'auto') return pref;
  if (typeof window === 'undefined') return 'medium';
  const nav = navigator as Navigator & { deviceMemory?: number };
  return detectQuality({
    coarsePointer: window.matchMedia?.('(pointer: coarse)').matches ?? false,
    screenWidth: window.innerWidth,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
  });
}
