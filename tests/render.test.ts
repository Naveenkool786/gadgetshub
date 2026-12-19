import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectQuality, FpsMonitor, lowerQuality, QUALITY } from '../src/playerhub/render/quality.ts';

test('quality presets get cheaper from high to low', () => {
  assert.ok(QUALITY.high.pixelRatioCap > QUALITY.medium.pixelRatioCap && QUALITY.medium.pixelRatioCap > QUALITY.low.pixelRatioCap);
  assert.equal(QUALITY.low.shadows, false);
  assert.equal(QUALITY.low.modelLod, 'low');
  assert.equal(QUALITY.high.modelLod, 'high');
});

test('device detection picks a conservative starting quality', () => {
  assert.equal(detectQuality({ coarsePointer: false, screenWidth: 1600, deviceMemory: 16, hardwareConcurrency: 12 }), 'high');
  assert.equal(detectQuality({ coarsePointer: true, screenWidth: 390, deviceMemory: 6, hardwareConcurrency: 8 }), 'medium');
  assert.equal(detectQuality({ coarsePointer: true, screenWidth: 390, deviceMemory: 3, hardwareConcurrency: 4 }), 'low');
  assert.equal(detectQuality({ coarsePointer: false, screenWidth: 1280, deviceMemory: 2 }), 'low');
});

test('FPS monitor downgrades only after sustained slow frames', () => {
  const m = new FpsMonitor(10, 40, 2);
  let down = false;
  for (let i = 0; i < 10; i++) down = m.frame(33).downgrade; // ~30 fps, 1st window
  assert.equal(down, false);
  for (let i = 0; i < 10; i++) down = m.frame(16).downgrade; // recovers
  assert.equal(down, false);
  for (let i = 0; i < 20; i++) down = m.frame(40).downgrade || down; // two slow windows
  assert.equal(down, true);
  assert.equal(lowerQuality('high'), 'medium');
  assert.equal(lowerQuality('low'), 'low');
});
