import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { expect, type Locator, type Page } from '@playwright/test';

import { test } from './browser';
import { touch } from './touch';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve('docs/design/prototype/index.html')).href);
});

function buttons(page: Page) {
  const button = (name: string | RegExp) =>
    page.getByRole('button', { name, exact: typeof name === 'string' });
  async function tap(...labels: (string | RegExp)[]) {
    for (const label of labels) await button(label).tap();
  }
  async function open() {
    await tap('导入模型', /选择 ZIP/, /常服/);
    await expect(button('当前模型')).toContainText('仅本次');
  }
  return { button, tap, open };
}
async function rect(locator: Locator) {
  const bounds = await locator.boundingBox();
  if (!bounds) throw Error('Expected a visible gesture target');
  return { ...bounds, cx: bounds.x + bounds.width / 2, cy: bounds.y + bounds.height / 2 };
}

test('example library reopens only saved looks and removal leaves the scene active', async ({
  page,
}) => {
  const { button, tap, open } = buttons(page);
  await tap('模型库');
  await expect(page.getByRole('heading', { name: '模型库还是空的' })).toBeVisible();
  await tap('返回');
  await open();
  await tap('当前模型', /加入模型库/);
  await expect(page.getByText('已加入模型库')).toBeVisible();
  await tap('导入模型', /选择 ZIP/, /演出服/);
  await expect(button('当前模型')).toContainText('星翼');
  await tap('当前模型', /加入模型库/, '切换模型');
  const search = page.getByRole('searchbox');
  await search.fill('星翼');
  await expect(button('打开星野铃')).toHaveCount(0);
  await search.fill('不存在');
  await tap('清除搜索', '打开星野铃');
  await expect(button('当前模型')).toContainText('星野铃PMX');
  await expect(button('鉴赏')).toHaveAttribute('aria-current', 'page');
  await tap('当前模型', '关闭模型');
  await page.reload();
  await tap('模型库');
  await expect(button('打开星野铃 · 星翼')).toBeVisible();
  await tap('打开星野铃', '当前模型', '切换模型', '星野铃更多操作', '从模型库移除', '移除', '返回');
  await expect(button('当前模型')).toContainText('仅本次');
  await tap('当前模型', '关闭模型', '模型库');
  await expect(button('打开星野铃')).toHaveCount(0);
});

test('cancelled or failed switch preserves edits and retry resets only the model', async ({
  page,
}) => {
  const { button, tap, open } = buttons(page);
  await open();
  await tap('舞台', '蜜桃夕照', '地面网格', '姿势', '骨骼编辑', '增大 Z');
  const value = button('Z 轴数值');
  await expect(value).toHaveText('1°');
  await tap('当前模型', '导入模型', /更多导入情形/, /读取失败/, '取消');
  await expect(value).toHaveText('1°');
  await tap('当前模型', '导入模型', /更多导入情形/, /读取失败/, '继续切换', '取消');
  await expect(value).toHaveText('1°');
  await tap('当前模型', '导入模型', /更多导入情形/, /读取失败/, '继续切换');
  await expect(page.getByRole('dialog')).toContainText('已保留');
  await tap('返回');
  await expect(value).toHaveText('1°');
  await tap('姿势调整', /暂存姿势/, '当前模型', '导入模型', /更多导入情形/, /读取失败/, '重试');
  await expect(button('当前模型')).toContainText('星翼');
  await tap('舞台');
  await expect(button('蜜桃夕照')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('地面网格')).toHaveAttribute('aria-pressed', 'true');
  await tap('姿势', '骨骼编辑', '姿势调整', /恢复姿势/);
  await expect(page.getByRole('status')).toContainText('还没有暂存姿势');
  await tap('关闭弹窗', '当前模型', '导入模型', /选择 ZIP/, /常服/);
  await tap('姿势', '骨骼编辑');
  await expect(value).toHaveText('0°');
  await tap('姿势调整', /恢复姿势/);
  await expect(value).toHaveText('1°');
});

test('playback seeks, pauses and retains the frame through focus, orientation and home', async ({
  page,
}) => {
  const { button, tap, open } = buttons(page);
  await open();
  await tap('动作', '载入 VMD', /春日舞步/);
  const track = page.getByRole('slider', { name: '动作时间轴' });
  await expect(track).toHaveAttribute('aria-valuenow', '0');
  await tap('播放速度', '1.5×', '播放');
  await expect(track).not.toHaveAttribute('aria-valuenow', '0');
  const line = await rect(page.locator('.track'));
  const drag = await touch(page);
  await drag('touchStart', [line.cx, line.cy]);
  await drag('touchMove', [line.x + (line.width * 2) / 3, line.cy - 80]);
  await drag('touchCancel');
  await expect(button('播放')).toBeVisible();
  const frame = Number(await track.getAttribute('aria-valuenow'));
  expect(Math.abs(frame - 900)).toBeLessThanOrEqual(1);
  await tap('专注模式');
  await expect(track).toHaveCount(0);
  await page.setViewportSize({ width: 1194, height: 834 });
  await page.keyboard.press('Escape');
  await expect(track).toHaveAttribute('aria-valuenow', String(frame));
  await track.press('End');
  await tap('重播', '姿势', '专注模式', '退出专注');
  await expect(button('暂停')).toBeVisible();
  await tap('首页', '返回舞台');
  await expect(button('播放')).toBeVisible();
  await expect(button('姿势')).toHaveAttribute('aria-current', 'page');
  await tap('动作', '动作文件', /更换动作/, /夜风/);
  await expect(page.getByRole('dialog')).toContainText('原动作和调整已保留');
  await page.keyboard.press('Escape');
  await expect(button('动作文件')).toContainText('春日舞步');
});

test('failed save stays temporary, missing texture and motion errors can be resolved', async ({
  page,
}) => {
  const { button, tap } = buttons(page);
  await tap('导入模型', /更多导入情形/, /入库失败/, '当前模型', /加入模型库/);
  await expect(page.getByRole('dialog')).toContainText('未能加入模型库');
  await tap('继续预览', '首页', '模型库');
  await expect(page.getByText('模型库还是空的')).toBeVisible();
  await tap('返回', '返回舞台', '当前模型', /加入模型库/, '导入模型', /更多导入情形/, /缺少贴图/);
  await expect(button('当前模型')).toContainText('缺少 2 张贴图');
  await tap('当前模型');
  await expect(page.getByRole('dialog')).toContainText('textures/jacket.png');
  await tap(/重新选择贴图/, '关闭弹窗');
  await expect(button('当前模型')).not.toContainText('缺少');
  await tap(
    '材质与配件',
    '星环显示中',
    '当前模型',
    '导入模型',
    /更多导入情形/,
    /春日舞步/,
    '前往动作',
  );
  await expect(button('播放')).toBeDisabled();
  await tap('载入 VMD', /春日舞步/, '鉴赏');
  await expect(button('星环已隐藏')).toBeVisible();
});

test('wrist, panel and camera have separate touch ownership and one undo per drag', async ({
  page,
}) => {
  const { button, tap, open } = buttons(page);
  await open();
  await tap('姿势', '骨骼编辑', 'IK');
  const wrist = button('左腕手柄');
  const figure = page.locator('.figure');
  const camera = () => figure.evaluate((el) => window.getComputedStyle(el).transform);
  const initial = await camera();
  const drag = await touch(page);
  const { cx, cy } = await rect(wrist);
  await drag('touchStart', [cx, cy]);
  await drag('touchMove', [cx - 22, cy + 10]);
  await drag('touchStart', [cx - 22, cy + 10], [90, 190]);
  await drag('touchMove', [cx - 51, cy + 20], [55, 160]);
  await drag('touchEnd');
  await expect(button('X 轴数值')).toHaveText('-0.60');
  expect(await camera()).toBe(initial);
  await tap('撤销');
  await expect(button('X 轴数值')).toHaveText('0.00');
  const panel = await rect(button('收起面板'));
  await drag('touchStart', [panel.cx, panel.cy]);
  await drag('touchMove', [panel.cx, panel.cy + 52]);
  await drag('touchEnd');
  await expect(wrist).toHaveCount(0);
  await tap('展开面板');
  expect(await camera()).toBe(initial);
  await drag('touchStart', [95, 220], [215, 220]);
  await drag('touchMove', [70, 220], [240, 220]);
  await drag('touchEnd');
  expect(await camera()).not.toBe(initial);
  await expect(button('选择关节')).toContainText('左腕');
  await tap('取景复位', '专注模式');
  await expect(wrist).toHaveCount(0);
  await tap('退出专注');
  await expect(wrist).toBeVisible();
  await expect(button('IK')).toHaveAttribute('aria-pressed', 'true');
  await page.setViewportSize({ width: 844, height: 390 });
  // Wait for the new projection before sampling a screen coordinate for the tap.
  const dot = page.locator('[data-point="1"]');
  await expect
    .poll(async () => {
      const model = await rect(figure);
      const point = await rect(dot);
      return Math.hypot(
        point.cx - model.x - model.width * 0.74,
        point.cy - model.y - model.height * 0.31,
      );
    })
    .toBeLessThan(1);
  const elbow = await rect(dot);
  await page.touchscreen.tap(elbow.cx, elbow.cy);
  await expect(button('选择关节')).toContainText('左肘');
  await expect(button('IK')).toBeDisabled();
  await tap('Z 轴数值');
  const editor = page.getByRole('spinbutton', { name: '数值' });
  await editor.fill('18');
  await editor.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button('Z 轴数值')).toHaveText('18°');
  await expect(button('Z 轴数值')).toBeFocused();
});
