import { expect, test, vi } from 'vitest';

import { createDiagnostics, mebibytes } from '../src/scene/diagnostics';

test('opt-in recording samples completed renders and coalesces each channel independently', () => {
  const read = vi.fn<() => { meshes: number }>(() => ({ meshes: 2 }));
  const monitor = createDiagnostics(read);
  monitor.changed(0);
  monitor.render(5);
  expect(monitor.report()).toBeUndefined();
  expect(read).not.toHaveBeenCalled();

  monitor.start();
  monitor.render(10);
  monitor.input('joint', 11);
  monitor.input('joint', 14);
  monitor.input('camera', 12);
  monitor.render(20);
  monitor.render(40);
  const report = monitor.report()!;
  expect(report.fps).toBe(66.7);
  expect(report.frames).toEqual({ count: 2, p95Ms: 20, maxMs: 20 });
  expect(report.joint).toEqual({ count: 1, p95Ms: 6, maxMs: 6 });
  expect(report.camera.p95Ms).toBe(8);
  expect(report.history).toEqual([{ firstFrameMs: null, scene: { meshes: 2 } }]);
  monitor.clear();
  expect(monitor.report()).toBeUndefined();
  monitor.start();
  expect(monitor.report()!.history).toHaveLength(0);
});

test('background intervals, invalid clocks and old scene inputs are excluded', () => {
  const monitor = createDiagnostics(() => null);
  monitor.start();
  monitor.render(10);
  monitor.input('joint', 12);
  monitor.interrupt();
  monitor.render(10000);
  monitor.input('camera', Date.now());
  monitor.render(10020);
  expect(monitor.report()).toMatchObject({
    fps: 50,
    joint: { count: 0, p95Ms: null },
    camera: { count: 0 },
  });
  monitor.input('camera', 10021);
  monitor.changed(10022);
  monitor.render(10037);
  const report = monitor.report()!;
  expect(report.history[1]?.firstFrameMs).toBe(15);
  expect(report.frames.count).toBe(0);
  expect(report.camera.count).toBe(0);
  monitor.changed(10040);
  monitor.interrupt();
  monitor.render(50000);
  expect(monitor.report()!.history[2]?.firstFrameMs).toBeNull();
});

test('rolling percentiles and scene history stay bounded', () => {
  const monitor = createDiagnostics(() => null);
  monitor.start();
  for (let i = 0; i < 25; i++) {
    monitor.changed(i * 50);
    monitor.render(i * 50 + i);
  }
  let time = 1224;
  for (let i = 0; i < 610; i++) {
    time += i < 10 ? 500 : i < 580 ? 10 : 20;
    monitor.render(time);
  }
  const report = monitor.report()!;
  expect(report.history).toHaveLength(20);
  expect(report.history[0]?.firstFrameMs).toBe(5);
  expect(report.frames).toEqual({ count: 600, p95Ms: 10, maxMs: 20 });
  expect(report.fps).toBe(95.2);
  expect(mebibytes()).toBeNull();
  expect(mebibytes(Number.NaN)).toBeNull();
  expect(mebibytes(1572864)).toBe(1.5);
});
