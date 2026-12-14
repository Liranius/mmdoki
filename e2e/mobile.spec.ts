import { expect, type Page } from '@playwright/test';

import type { mountViewer } from '../src/scene/viewer';
import { test } from './browser';
import { makePmx } from './pmxFixture';
import { makeVmd } from './vmdFixture';

type Report = NonNullable<ReturnType<ReturnType<typeof mountViewer>['diagnostics']['report']>>;

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});

function controls(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  async function start() {
    await page.goto('/');
    await expect(button('导入')).toBeVisible();
    await button('操作说明').tap();
    await button('性能诊断').tap();
    await button('开始记录').tap();
    await expect(button('查看性能诊断')).toBeVisible();
  }
  async function load(chain = false) {
    await button('导入').tap();
    await page.getByLabel('PMX 和贴图').setInputFiles({
      name: 'private-model.pmx',
      mimeType: 'application/octet-stream',
      buffer: makePmx('', false, chain),
    });
    await expect(button('骨骼')).toBeVisible();
    await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });
  }
  async function report() {
    await button('查看性能诊断').tap();
    const href = await page.getByRole('link', { name: '保存报告' }).getAttribute('href');
    const json = decodeURIComponent(href!.slice(href!.indexOf(',') + 1));
    expect(json).not.toContain('private-');
    return JSON.parse(json) as Report;
  }
  return { button, start, load, report };
}

async function touch(page: Page) {
  const session = await page.context().newCDPSession(page);
  // Playwright's hasTouch reports one contact. Babylon sizes its pointer
  // slots from navigator.maxTouchPoints when the engine is constructed.
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  return async (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: number[][]) => {
    // Hold the endpoint briefly before lifting. A single instantaneous fling
    // can suppress Chromium's next click even when it sends both pointer events.
    if (type === 'touchEnd') {
      await page.evaluate(async () => {
        for (let i = 0; i < 7; i++) await new Promise(requestAnimationFrame);
      });
    }
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x: x!, y: y!, id })),
    });
  };
}

test('touch picks and edits a joint while camera drags and pinches keep the selection', async ({
  page,
}) => {
  const { button, start, load, report } = controls(page);
  const send = await touch(page);
  await start();
  expect(await page.evaluate(() => navigator.maxTouchPoints)).toBe(5);
  await load();
  await button('骨骼').tap();
  const bone = page.getByLabel('选择骨骼');
  const handle = page.getByRole('slider', { name: '关节手柄' });
  const center = async () => {
    const box = (await handle.boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  await expect(bone).toHaveValue('0');
  const [left, y] = await center();
  const right = 390 - left;
  await page.touchscreen.tap(right, y);
  await expect(bone).toHaveValue('1');
  await send('touchStart', [right, y]);
  for (const dx of [8, 16, 24, 32]) {
    await send('touchMove', [right + dx, y]);
    await expect(page.getByLabel('调整数值')).toHaveValue(String(dx));
  }
  await send('touchEnd');
  await expect(page.getByLabel('调整数值')).toHaveValue('32');
  await button('撤销').tap();
  await expect(page.getByLabel('调整数值')).toHaveValue('0');
  await send('touchStart', [left - 50, y]);
  await send('touchMove', [left, y]);
  await send('touchEnd');
  await expect(bone).toHaveValue('1');
  await expect.poll(async () => Math.abs((await center())[0] - right)).toBeGreaterThan(1);
  const [before] = await center();
  await send('touchStart', [135, y + 65], [255, y + 65]);
  await send('touchMove', [120, y + 65], [270, y + 65]);
  await send('touchMove', [104, y + 65], [286, y + 65]);
  await send('touchEnd');
  await expect.poll(async () => (await center())[0]).toBeGreaterThan(before + 8);
  await expect(bone).toHaveValue('1');
  await expect(button('撤销')).toBeDisabled();
  const data = await report();
  expect(data.scene.buffer[0]).toBe(780);
  expect(data.camera.count).toBeGreaterThan(0);
  expect(data.joint.count).toBeGreaterThan(0);
  expect(data.frames.p95Ms).toBeGreaterThan(0);
  const saved = page.waitForEvent('download');
  await page.getByRole('link', { name: '保存报告' }).tap();
  expect((await saved).suggestedFilename()).toBe('mmdoki-diagnostics.json');
  await button('结束并清空').tap();
  await expect(page.getByRole('link', { name: '保存报告' })).toBeHidden();
  await button('关闭性能诊断').tap();
  await expect(button('查看性能诊断')).toBeHidden();
});

test('offline touch playback, rotation and repeated unloads report scene resources without file names', async ({
  page,
  context,
}) => {
  const { button, start, load, report } = controls(page);
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await start();
  for (let i = 0; i < 3; i++) {
    await load(true);
    await button('骨骼').tap();
    await page.getByLabel('VMD 动作').setInputFiles({
      name: 'private-motion.vmd',
      mimeType: 'application/octet-stream',
      buffer: makeVmd(),
    });
    await button('播放').tap();
    await expect
      .poll(async () => Number(await page.getByLabel('动作帧').inputValue()))
      .toBeGreaterThan(1);
    await button('暂停').tap();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(button('完成')).toBeInViewport();
    await button('完成').tap();
    await button('模型').tap();
    await button('返回初始场景').tap();
    await expect(button('导入')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
  }
  const data = await report();
  expect(data.history).toHaveLength(7);
  expect(data.scene.model).toBeNull();
  expect(data.scene.wasmMiB).toBeGreaterThan(0);
  const loads = data.history.filter((entry) => entry.scene.model);
  expect(loads).toHaveLength(3);
  for (const load of loads) {
    expect(load.firstFrameMs).toBeGreaterThan(0);
    expect(load.scene.model).toMatchObject({
      runtime: 'SPR',
      bones: 14,
      materials: 2,
      triangles: 4,
    });
  }
  for (const { scene } of data.history.filter((entry) => !entry.scene.model)) {
    expect(scene.scenes).toBe(1);
    expect(scene.meshes).toBe(data.scene.meshes);
    expect(scene.textures).toBe(data.scene.textures);
  }
});
