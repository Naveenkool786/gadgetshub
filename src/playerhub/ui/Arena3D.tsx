/**
 * 3D arena preview (orbiting camera, fighters in idle stance). Lazy-loaded,
 * so Three.js only downloads when this screen opens.
 */
import { useEffect, useRef } from 'react';
import type { CharacterProfile, Costume } from '../characters/types';
import { ArenaRenderer } from '../render/ArenaRenderer';
import { modelProvider } from '../render/modelProvider';
import { FpsMonitor, lowerQuality, QUALITY, type QualityLevel } from '../render/quality';

export interface ArenaFighter {
  profile: CharacterProfile;
  costume: Costume;
}

export default function Arena3D({ fighters, quality, onStats }: { fighters: [ArenaFighter, ArenaFighter]; quality: QualityLevel; onStats?: (s: { fps: number; quality: QualityLevel }) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const statsRef = useRef(onStats);
  useEffect(() => {
    statsRef.current = onStats;
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    const arena = new ArenaRenderer(el, quality);
    const monitor = new FpsMonitor();
    Promise.all(fighters.map((f) => modelProvider.load(f.profile, f.costume, QUALITY[quality]))).then((visuals) => {
      if (disposed) return visuals.forEach((v) => v.dispose());
      visuals.forEach((v, i) => arena.setFighter(i as 0 | 1, v));
    });
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const { fps, downgrade } = monitor.frame(t - last);
      last = t;
      if (downgrade && arena.qualityLevel !== 'low') arena.setQuality(lowerQuality(arena.qualityLevel));
      arena.orbit(t);
      arena.render();
      statsRef.current?.({ fps: Math.round(fps), quality: arena.qualityLevel });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      arena.dispose();
    };
  }, [fighters, quality]);

  return <div ref={host} className="arena-canvas" data-testid="arena-canvas" />;
}
