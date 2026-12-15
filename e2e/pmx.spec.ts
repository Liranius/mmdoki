import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Page } from '@playwright/test';

import { makeZip } from '../tests/zipFixture';
import { test } from './browser';
import { makePmx } from './pmxFixture';
import { makeFadeVmd, makeVmd } from './vmdFixture';

async function hideGrid(page: Page) {
  await page.getByRole('button', { name: '预览初始场景' }).click();
  await page.getByRole('button', { name: '舞台' }).click();
  await page.getByRole('button', { name: '网格' }).click();
}

async function greenTexture(page: Page) {
  const url = await page.evaluate(() => {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 8;
    const ctx = tile.getContext('2d')!;
    ctx.fillStyle = 'rgba(0,255,0,0.5)';
    ctx.fillRect(0, 0, 8, 8);
    return tile.toDataURL();
  });
  return Buffer.from(url.split(',')[1]!, 'base64');
}

// Read the middle of each panel after the scene frame and before WebGL clears it.
function samplePanels(page: Page) {
  return page.locator('canvas').evaluate(async (canvas: HTMLCanvasElement) => {
    await new Promise(requestAnimationFrame);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 100;
    const ctx = tile.getContext('2d')!;
    ctx.drawImage(canvas, 0, 0, 100, 100);
    const pixel = (x: number) => [...ctx.getImageData(x, 50, 1, 1).data];
    return { left: pixel(30), right: pixel(70) };
  });
}

test('offline folder import resolves relative textures, blends alpha and simulates gravity', async ({
  page,
  context,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  const folder = testInfo.outputPath('模型包');
  await mkdir(join(folder, '主'), { recursive: true });
  await mkdir(join(folder, 'tex'), { recursive: true });
  await writeFile(join(folder, '主', '面板.PMX'), makePmx('..\\Tex\\色.png'));
  await writeFile(join(folder, '配件.pmx'), makePmx('missing.png', false));
  await writeFile(join(folder, 'tex', '色.PNG'), await greenTexture(page));
  await writeFile(join(folder, '色.PNG'), 'wrong path');
  await hideGrid(page);
  await page.getByRole('button', { name: '导入模型' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '选择文件夹' }).click();
  await (await chooser).setFiles(folder);
  await page.getByRole('button', { name: '模型包/主/面板.PMX' }).click();
  await expect(page.getByRole('status')).toHaveText('物理已开启 · 1 个刚体');
  await expect
    .poll(async () => (await samplePanels(page)).left)
    .toEqual([0, expect.any(Number), 0, 128]);
  const { left } = await samplePanels(page);
  expect(left[1]).toBeGreaterThan(100);
  // The second panel falls out of view. Reinitialization brings it back for a frame.
  await expect.poll(async () => (await samplePanels(page)).right[3]).toBe(0);
  await page.getByRole('button', { name: '取景复位' }).click();
  expect((await samplePanels(page)).right[3]).toBe(0);
  await page.getByRole('button', { name: '模型', exact: true }).click();
  const red = await page
    .getByRole('button', { name: '重置物理' })
    .evaluate(async (button: HTMLButtonElement) => {
      button.click();
      await new Promise(requestAnimationFrame);
      const tile = document.createElement('canvas');
      const ctx = tile.getContext('2d')!;
      ctx.drawImage(document.querySelector('canvas')!, 0, 0, 100, 100);
      return ctx.getImageData(70, 50, 1, 1).data[0];
    });
  expect(red).toBeGreaterThan(100);
  await expect.poll(async () => (await samplePanels(page)).right[3]).toBe(0);
  await page.getByRole('button', { name: '模型' }).click();
  await page.getByRole('button', { name: '关闭模型' }).click();
  await page.getByRole('button', { name: '预览初始场景' }).click();
  await expect(page.getByText('初始场景', { exact: true })).toBeVisible();
});

test('missing textures stay local and invalid replacements leave the active model intact', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('not-selected.png')) requests.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: '导入模型' }).click();
  const input = page.getByLabel('PMX 和贴图');
  const name = 'panels.pmx';
  const mimeType = 'application/octet-stream';
  await input.setInputFiles({ name, mimeType, buffer: makePmx('not-selected.png', false) });
  await expect(page.getByRole('status')).toContainText('1 张贴图未加载');
  await page.getByRole('button', { name: '模型' }).click();
  await expect(page.getByText('not-selected.png')).toBeVisible();
  await input.setInputFiles({ name: 'invalid.pmx', mimeType, buffer: Buffer.from('broken') });
  await expect(page.getByRole('alert')).toContainText('导入失败');
  await page.keyboard.press('Escape');
  await expect(page.getByTitle(name)).toBeVisible();
  await expect.poll(async () => (await samplePanels(page)).right[0]).toBeGreaterThan(100);
  await page.getByRole('button', { name: '模型' }).click();
  await input.setInputFiles([
    { name, mimeType, buffer: makePmx('tex/色.png', false) },
    { name: '色.png', mimeType: 'image/png', buffer: await greenTexture(page) },
  ]);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('status')).toHaveText('模型无刚体');
  await expect.poll(async () => (await samplePanels(page)).left[3]).toBe(128);
  expect(requests).toEqual([]);
});

test('a failed WASM download can be retried without a reload or a new file', async ({ page }) => {
  await page.addInitScript(() => {
    const fetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = input instanceof Request ? input.url : input.toString();
      if (url.endsWith('.wasm')) {
        window.fetch = fetch;
        return Promise.reject(new TypeError('Interrupted WASM download'));
      }
      return fetch(input, init);
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: '导入模型' }).click();
  const input = page.getByLabel('PMX 和贴图');
  const file = { name: 'retry.pmx', mimeType: 'application/octet-stream', buffer: makePmx('') };
  await input.setInputFiles(file);
  await expect(page.getByRole('alert')).toContainText('导入失败');
  await input.setInputFiles(file);
  await expect(page.getByRole('status')).toHaveText('物理已开启 · 1 个刚体');
});

test('the compact landscape toolbar stays clear of the wordmark and opens the picker', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/');
  await page.getByRole('button', { name: '预览初始场景' }).click();
  const tools = page.getByRole('group', { name: '视图控制' });
  await expect(tools).toBeVisible();
  const box = (await tools.boundingBox())!;
  const logo = (await page.getByRole('img', { name: 'MMDoki' }).boundingBox())!;
  expect(logo.x + logo.width).toBeLessThan(box.x);
  await page.getByRole('button', { name: '导入模型' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '选择文件', exact: true }).click();
  await (
    await chooser
  ).setFiles({ name: 'readme.txt', mimeType: 'text/plain', buffer: Buffer.alloc(0) });
  await expect(page.getByRole('alert')).toContainText('未找到 PMX');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '导入模型' })).toBeFocused();
});

test('offline ZIP picker opens a nested model with its own relative textures', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'showOpenFilePicker', { value: undefined });
  });
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  const green = await greenTexture(page);
  const inner = await makeZip({
    '日本語/模型/パネル.PMX': makePmx('..\\tex\\色.png', false),
    '日本語/tex/色.png': green,
    '附件.pmx': makePmx('missing.png'),
  });
  const outer = await makeZip({
    '多个目录/内层.ZIP': inner,
    '日本語/tex/色.png': Buffer.from('different package'),
    '根目录.pmx': makePmx('missing.png'),
  });
  await hideGrid(page);
  await page.getByRole('button', { name: '导入模型' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '选择 ZIP' }).click();
  await (await chooser).setFiles({ name: '合集.zip', mimeType: 'application/zip', buffer: outer });
  const child = page.getByRole('button', { name: '合集.zip/多个目录/内层.ZIP' });
  await child.click();
  const pmx = page.getByRole('button', { name: '内层.ZIP/日本語/模型/パネル.PMX' });
  await expect(pmx).toBeVisible();
  await page.getByRole('button', { name: '返回上一级' }).click();
  await expect(pmx).toHaveCount(0);
  await child.click();
  await pmx.click();
  await expect(page.getByTitle('パネル.PMX')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('模型无刚体');
  await expect.poll(async () => (await samplePanels(page)).left[3]).toBe(128);
});

test('ZIP errors preserve the scene, then a single valid PMX opens automatically', async ({
  page,
}) => {
  await page.goto('/');
  const zip = page.getByLabel('ZIP 模型包');
  const mimeType = 'application/zip';
  const name = 'test.zip';
  await page.getByRole('button', { name: '导入模型' }).click();
  await zip.setInputFiles({
    name,
    mimeType,
    buffer: await makeZip({ '模型/主.pmx': makePmx('', false) }),
  });
  await expect(page.getByTitle('主.pmx')).toBeVisible();
  await page.getByRole('button', { name: '模型' }).click();
  await zip.setInputFiles({ name, mimeType, buffer: Buffer.from('broken') });
  await expect(page.getByRole('alert')).toContainText('当前模型已保留');
  await zip.setInputFiles({
    name,
    mimeType,
    buffer: await makeZip({ 'readme.txt': Buffer.from('empty') }),
  });
  await expect(page.getByRole('alert')).toContainText('未找到 PMX');
  await expect(page.getByTitle('主.pmx')).toBeVisible();
  await zip.setInputFiles({
    name,
    mimeType,
    buffer: await makeZip({ 'new.pmx': makePmx('missing.png', false) }),
  });
  await expect(page.getByTitle('new.pmx')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('1 张贴图未加载');
});

test('a legacy ZIP can be relabeled before model selection', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '导入模型' }).click();
  const buffer = await makeZip(
    { 'legacy.pmx': makePmx('', false) },
    {
      useUnicodeFileNames: false,
      encodeText: (_, type) =>
        type === 'filename' ? Buffer.from('83828366838b2e706d78', 'hex') : undefined,
    },
  );
  await page
    .getByLabel('ZIP 模型包')
    .setInputFiles({ name: 'jp.zip', mimeType: 'application/zip', buffer });
  const encoding = page.getByLabel('文件名编码');
  const model = page.getByRole('button', { name: 'jp.zip/モデル.pmx' });
  await encoding.selectOption('gb18030');
  await expect(model).toHaveCount(0);
  await encoding.selectOption('shift_jis');
  await model.click();
  await expect(page.getByTitle('モデル.pmx')).toBeVisible();
});

test('material overrides survive motion changes and release to the current Morph and visibility', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const mimeType = 'application/octet-stream';
  const alpha = async () => {
    const { left, right } = await samplePanels(page);
    return [left[3], right[3]];
  };
  await page.goto('/');
  await hideGrid(page);
  await button('导入模型').click();
  await page.getByLabel('PMX 和贴图').setInputFiles({
    name: 'same.pmx',
    mimeType,
    buffer: makePmx('', false, false, ['配件', '配件']),
  });
  await button('材质').click();
  await expect(button('完成')).toBeFocused();
  await expect.poll(alpha).toEqual([255, 255]);
  await button('隐藏 2 配件').click();
  await expect.poll(alpha).toEqual([255, 0]);
  await button('已隐藏 1').click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(button('材质')).toBeFocused();

  await button('动作').click();
  const motion = page.getByLabel('VMD 动作');
  const timeline = page.getByLabel('动作帧');
  await motion.setInputFiles({ name: 'move.vmd', mimeType, buffer: makeVmd('bone0') });
  await expect(timeline).toHaveAttribute('title', 'move.vmd');
  await button('播放').click();
  await expect.poll(async () => Number(await timeline.inputValue())).toBeGreaterThan(1);
  await expect.poll(async () => (await alpha())[1]).toBe(0);
  await motion.setInputFiles({ name: 'fade.vmd', mimeType, buffer: makeFadeVmd() });
  await expect(timeline).toHaveAttribute('title', 'fade.vmd');
  await expect.poll(alpha).toEqual([255, 0]);
  await button('鉴赏').click();
  await button('材质').click();
  await expect(button('已隐藏 1')).toHaveAttribute('aria-pressed', 'true');
  await button('已隐藏 1').click();
  await button('恢复 2 配件').click();
  await expect.poll(alpha).toEqual([255, 128]);

  await button('隐藏 1 配件').click();
  await button('隐藏 2 配件').click();
  await button('完成').click();
  await button('动作').click();
  await timeline.fill('60');
  await button('鉴赏').click();
  await button('材质').click();
  await button('全部恢复').click();
  await expect.poll(alpha).toEqual([0, 0]);
  await button('隐藏 2 配件').click();
  await button('完成').click();
  await button('动作').click();
  await timeline.press('End');
  await expect.poll(alpha).toEqual([255, 0]);
  await button('鉴赏').click();
  await button('材质').click();
  await button('恢复 2 配件').click();
  await expect.poll(alpha).toEqual([255, 0]);
  await button('完成').click();
  await button('动作').click();
  await button('卸载动作').click();
  await expect.poll(alpha).toEqual([255, 255]);
});

test('material search and single-material overrides stay scoped to the loaded model', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const model = {
    name: 'one.pmx',
    mimeType: 'application/octet-stream',
    buffer: makePmx('', false, false, ['Ribbon']),
  };
  await page.goto('/');
  await hideGrid(page);
  await button('导入模型').click();
  const input = page.getByLabel('PMX 和贴图');
  await input.setInputFiles(model);
  await expect(button('模型')).toBeInViewport({ ratio: 1 });
  await expect(button('自转')).toBeInViewport({ ratio: 1 });
  await button('材质').click();
  const search = page.getByLabel('搜索材质');
  await search.fill('袖');
  await expect(page.getByText('未找到匹配的材质')).toBeVisible();
  await search.fill('rIB');
  await button('隐藏 1 Ribbon').click();
  await expect.poll(async () => (await samplePanels(page)).left[3]).toBe(0);
  await button('完成').click();
  await button('取景复位').click();
  await button('模型').click();
  await input.setInputFiles({ ...model, buffer: Buffer.from('damaged') });
  await expect(page.getByRole('alert')).toContainText('导入失败');
  await page.keyboard.press('Escape');
  await button('材质').click();
  await expect(button('恢复 1 Ribbon')).toBeVisible();
  await button('完成').click();
  await button('模型').click();
  await input.setInputFiles(model);
  await button('材质').click();
  await expect(button('全部恢复')).toBeDisabled();
  await expect.poll(async () => (await samplePanels(page)).left[3]).toBe(255);
});
