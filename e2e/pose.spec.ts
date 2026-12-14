import { expect, type Page } from '@playwright/test';

import { test } from './browser';
import { makePmx } from './pmxFixture';
import { makeVmd } from './vmdFixture';

function controls(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const bone = page.getByLabel('选择骨骼');
  const number = page.getByLabel('调整数值');
  const marker = page.getByRole('slider', { name: '关节手柄' });
  const center = async () => {
    const box = (await marker.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const drag = async (dx: number, dy: number) => {
    const { x, y } = await center();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 5 });
    await page.mouse.up();
  };
  async function open(model = '导入模型', chain = true) {
    await button(model).click();
    await page.getByLabel('PMX 和贴图').setInputFiles({
      name: 'test.pmx',
      mimeType: 'application/octet-stream',
      buffer: makePmx('', false, chain),
    });
    await button('姿势').click();
    await expect(marker).toBeVisible();
  }
  return { button, bone, number, marker, center, drag, open };
}

test('the projected handle edits actual joints, groups undo and restores only the same PMX', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 736 });
  await page.goto('/');
  const { button, bone, number, center, drag, open } = controls(page);
  await open();
  await expect(bone).toBeFocused();
  await bone.selectOption('3');
  await expect(button('移动')).toHaveAttribute('aria-pressed', 'true');
  const viewport = (await page.locator('canvas').boundingBox())!;
  // The foot is below the hip even when the tool panel changes the usable height.
  await expect
    .poll(async () => (await center()).y)
    .toBeGreaterThan(viewport.y + viewport.height / 2);
  const start = await center();
  await drag(48, -42);
  await expect.poll(async () => (await center()).x).toBeCloseTo(start.x + 48, 0);
  await expect.poll(async () => (await center()).y).toBeCloseTo(start.y - 42, 0);
  await bone.selectOption('2');
  await expect.poll(async () => (await center()).x).toBeCloseTo(start.x + 48, 0);
  await button('撤销').click();
  await expect(button('撤销')).toBeDisabled();
  await expect.poll(async () => (await center()).x).toBeCloseTo(start.x, 0);
  await bone.selectOption('0');
  await button('转为 FK').click();
  await expect(button('转为 IK')).toBeVisible();
  await drag(45, 0);
  await expect(number).toHaveValue('45');
  await bone.selectOption('2');
  await expect.poll(async () => (await center()).x).toBeGreaterThan(start.x + 100);
  const fk = await center();
  await button('暂存姿势').click();
  await button('清除调整').click();
  await expect.poll(async () => (await center()).x).toBeCloseTo(start.x, 0);
  await button('完成').click();
  await expect(button('展开面板')).toBeFocused();
  await open('模型', false);
  await expect(button('恢复姿势')).toBeDisabled();
  await button('完成').click();
  await open('模型');
  await button('恢复姿势').click();
  await bone.selectOption('2');
  await expect.poll(async () => (await center()).x).toBeCloseTo(fk.x, 0);
  await expect.poll(async () => (await center()).y).toBeCloseTo(fk.y, 0);
});

test('offline VMD playback, paused edits, failure recovery and returning to the source motion', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  const { button, bone, center, drag, open } = controls(page);
  await open();
  await bone.selectOption('3');
  await button('动作').click();
  const input = page.getByLabel('VMD 动作');
  const file = { name: 'local.vmd', mimeType: 'application/octet-stream', buffer: makeVmd() };
  await input.setInputFiles(file);
  await button('播放').click();
  const timeline = page.getByLabel('动作帧');
  await expect.poll(async () => Number(await timeline.inputValue())).toBeGreaterThan(1);
  await button('姿势').click();
  const number = page.getByLabel('调整数值');
  await number.fill('0.75');
  const start = Number(await timeline.inputValue());
  await expect.poll(async () => Number(await timeline.inputValue())).toBeGreaterThan(start);
  await expect(number).toHaveValue('0.75');
  await number.press('Enter');
  await button('暂停').click();
  await expect(number).toHaveValue('0.75');
  await button('撤销').click();
  await expect(number).toHaveValue('0');
  await button('动作').click();
  await timeline.press('Home');
  await button('姿势').click();
  const x = async () => (await center()).x;
  const canvas = (await page.locator('canvas').boundingBox())!;
  await expect.poll(x).toBeCloseTo(canvas.x + canvas.width / 2, 0);
  await button('动作').click();
  await timeline.press('End');
  await button('姿势').click();
  await expect.poll(x).toBeGreaterThan(canvas.x + canvas.width / 2 + 45);
  const end = await center();
  await drag(-30, 0);
  await expect.poll(x).toBeCloseTo(end.x - 30, 0);
  await expect(timeline).toHaveValue('120');
  await button('动作').click();
  await input.setInputFiles({ ...file, buffer: makeVmd('unknown') });
  await expect(page.getByRole('alert')).toContainText('未载入动作');
  await expect(timeline).toHaveValue('120');
  await button('姿势').click();
  await button('清除调整').click();
  await expect.poll(x).toBeCloseTo(end.x, 0);
  await button('动作').click();
  await button('卸载动作').click();
  await button('姿势').click();
  await expect(timeline).toHaveCount(0);
  await expect.poll(x).toBeCloseTo(canvas.x + canvas.width / 2, 0);
});

test('a wrist handle solves an arm without native IK and preserves FK when released', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 736 });
  await page.goto('/');
  const { open, button, bone, center, number, drag } = controls(page);
  await open();
  await bone.selectOption('8');
  await button('转为 IK').click();
  await expect(bone).toHaveValue('12');
  await expect(button('移动')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await center()).x).toBeGreaterThan(290);
  const start = await center();
  await drag(-48, 30);
  await expect.poll(async () => (await center()).x).toBeCloseTo(start.x - 48, 0);
  await expect.poll(async () => (await center()).y).toBeCloseTo(start.y + 30, 0);
  const moved = await center();
  await bone.selectOption('10');
  await expect(page.getByRole('status')).toHaveText('当前关节跟随手腕目标');
  await button('调整手腕目标').click();
  await number.fill('1');
  await number.press('Enter');
  await expect(page.getByRole('status')).toContainText('超出手臂可达范围');
  await button('撤销').click();
  await button('转为 FK').click();
  await expect(button('移动')).toBeDisabled();
  await expect.poll(async () => (await center()).x).toBeCloseTo(moved.x, 0);
  await expect.poll(async () => (await center()).y).toBeCloseTo(moved.y, 0);
  await button('清除调整').click();
  await expect.poll(async () => (await center()).x).toBeCloseTo(start.x, 0);
});
