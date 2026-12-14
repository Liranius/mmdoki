import { expect, type Page } from '@playwright/test';

import { test } from './browser';
import { makePmx } from './pmxFixture';
import { touch } from './touch';
import { makeVmd } from './vmdFixture';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
const file = {
  name: 'A.pmx',
  mimeType: 'application/octet-stream',
  buffer: makePmx('', false, true),
};
async function open(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await button('导入模型').tap();
  await page.getByLabel('PMX 和贴图').setInputFiles(file);
  await expect(page.getByTitle(file.name)).toBeVisible();
  return button;
}

test('focus, folding and rotation preserve the selection, overrides and camera', async ({
  page,
}) => {
  const send = await touch(page);
  const button = await open(page);
  await button('姿势').tap();
  const bone = page.getByLabel('选择骨骼');
  await bone.selectOption('8');
  await button('X').tap();
  const marker = page.getByRole('slider', { name: '关节手柄' });
  await expect(marker).toBeVisible();
  const at = async () => (await marker.boundingBox())!.x;
  const x = await at();
  const y = (await marker.boundingBox())!.y + 22;
  // The first contact owns the edit. A second finger crosses the viewport.
  await send('touchStart', [x + 22, y]);
  await send('touchStart', [x + 22, y], [80, 190]);
  await send('touchMove', [x + 8, y], [210, 200]);
  await send('touchEnd');
  await expect(page.getByLabel('调整数值')).toHaveValue('-14');
  await button('撤销').tap();
  await expect.poll(at).toBeCloseTo(x, 0);
  const handle = (await button('收起面板').boundingBox())!;
  await send('touchStart', [180, handle.y + 20]);
  await send('touchMove', [165, handle.y + 75]);
  await send('touchEnd');
  await expect(marker).toBeHidden();
  await button('展开面板').tap();
  await expect.poll(at).toBeCloseTo(x, 0);
  await button('进入专注').tap();
  await expect(marker).toBeHidden();
  await expect(page.getByRole('navigation')).toBeHidden();
  await expect(page.getByRole('button')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(button('姿势')).toHaveAttribute('aria-current', 'page');
  await expect.poll(at).toBeCloseTo(x, 0);
  await button('舞台').tap();
  await button('蜜桃夕照').tap();
  await button('网格').tap();
  await button('切换深色').tap();
  await button('姿势').tap();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.getByRole('navigation')).toHaveCount(1);
  await expect(bone).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(at).toBeCloseTo(x, 0);
  await expect(bone).toHaveValue('8');
  await expect(button('X')).toHaveAttribute('aria-pressed', 'true');
  await button('返回首页').tap();
  await button('返回舞台').tap();
  await expect(bone).toHaveValue('8');
  await button('舞台').tap();
  await expect(button('网格')).toHaveAttribute('aria-pressed', 'false');
  await expect(button('蜜桃夕照')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('切换浅色')).toBeVisible();
});

test('unsaved pose can cancel a model switch, survive a failed switch or be discarded', async ({
  page,
}) => {
  const button = await open(page);
  const picker = page.getByLabel('PMX 和贴图');
  await button('姿势').tap();
  const input = page.getByLabel('调整数值');
  await input.fill('17');
  await input.press('Enter');
  await button('模型').tap();
  const other = { ...file, name: 'B.pmx', buffer: makePmx('', false) };
  await picker.setInputFiles(other);
  await button('取消').tap();
  await button('关闭').tap();
  await expect(input).toHaveValue('17');
  await button('模型').tap();
  await picker.setInputFiles({ ...other, buffer: Buffer.from('bad') });
  await button('继续切换').tap();
  await expect(page.getByRole('alert')).toContainText('当前模型已保留');
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('17');
  await button('模型').tap();
  await button('关闭模型').tap();
  await button('取消').tap();
  await picker.setInputFiles(other);
  await button('继续切换').tap();
  await expect(page.getByTitle(other.name)).toBeVisible();
  await expect(button('鉴赏')).toHaveAttribute('aria-current', 'page');
  await button('姿势').tap();
  await expect(input).toHaveValue('0');
  await expect(button('撤销')).toBeDisabled();
});

test('short viewports keep the center clear and scroll materials inside the list', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('导入模型').tap();
  await page.getByLabel('PMX 和贴图').setInputFiles({
    ...file,
    buffer: makePmx('', false, false, [
      'first',
      ...Array.from({ length: 19 }, (_, i) => 'item-' + i),
    ]),
  });
  for (const size of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(size);
    const viewport = (await page.getByLabel('三维预览').boundingBox())!;
    const center = viewport.x + viewport.width / 2;
    for (const control of [button('模型'), page.getByRole('img', { name: 'MMDoki' })]) {
      await expect(control).toBeInViewport();
      const rect = (await control.boundingBox())!;
      expect(rect.x + rect.width).toBeLessThan(center - 20);
    }
    await button('材质').tap();
    const list = page.getByRole('list', { name: '材质列表' });
    await expect(page.getByRole('listitem')).toHaveCount(20);
    expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    await button('隐藏 20 item-18').tap();
    await expect(button('已隐藏 1')).toBeVisible();
    await button('全部恢复').tap();
    await expect(button('已隐藏 0')).toBeVisible();
    await button('完成').tap();
  }
});

test('one timeline drives compact playback, seeking, replay and paused home return', async ({
  page,
}) => {
  const button = await open(page);
  await button('动作').tap();
  await page.getByLabel('VMD 动作').setInputFiles({ ...file, name: 'move.vmd', buffer: makeVmd() });
  const timeline = page.getByLabel('动作帧');
  await page.getByLabel('播放速度').selectOption('0.5');
  await button('播放').tap();
  await button('姿势').tap();
  await expect(button('暂停')).toBeVisible();
  await button('进入专注').tap();
  const frame = async () => Number(await timeline.inputValue());
  const start = await frame();
  await expect.poll(frame).toBeGreaterThan(start);
  await button('退出专注').tap();
  await button('返回首页').tap();
  await button('返回舞台').tap();
  await expect(button('播放')).toBeVisible();
  await button('动作').tap();
  await expect(page.getByLabel('播放速度')).toHaveValue('0.5');
  await button('播放').tap();
  await timeline.fill('80');
  await expect(button('播放')).toBeVisible();
  await expect(timeline).toHaveValue('80');
  await timeline.press('End');
  await button('重播').tap();
  await expect.poll(frame).toBeLessThan(60);
  await button('回到开头').tap();
  await expect(button('播放')).toBeVisible();
  await expect(timeline).toHaveValue('0');
});
