import { expect, type Page } from '@playwright/test';

import { test } from './browser';

// Sample one frame after Babylon renders, before WebGL clears its drawing buffer.
function renderedPixels(page: Page, minAlpha = 200) {
  return page.locator('canvas').evaluate(
    (canvas: HTMLCanvasElement, threshold) =>
      new Promise<number>((resolve) => {
        requestAnimationFrame(() => {
          const sample = document.createElement('canvas');
          sample.width = sample.height = 96;
          const context = sample.getContext('2d')!;
          context.drawImage(canvas, 0, 0, 96, 96);
          const data = context.getImageData(0, 0, 96, 96).data;
          let count = 0;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i]! > threshold) count++;
          }
          resolve(count);
        });
      }),
    minAlpha,
  );
}

test('mobile viewport renders a solid object and toggles the scene controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: '预览初始场景' }).click();
  const spin = page.getByRole('button', { name: '自转' });
  await expect(spin).toBeVisible();
  await page.getByRole('button', { name: '舞台' }).click();
  const grid = page.getByRole('button', { name: '网格' });
  await grid.click();
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => renderedPixels(page)).toBeGreaterThan(500);
  await page.getByRole('button', { name: '鉴赏' }).click();
  const wireframe = page.getByRole('button', { name: '线框' });
  await wireframe.click();
  await expect(wireframe).toHaveAttribute('aria-pressed', 'true');
  await expect(async () => {
    // Count thin antialiased edges, but reject both a blank frame and a solid object.
    const pixels = await renderedPixels(page, 10);
    expect(pixels).toBeGreaterThan(50);
    expect(pixels).toBeLessThan(500);
  }).toPass({ timeout: 5000 });
  await wireframe.click();
  await expect(wireframe).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => renderedPixels(page)).toBeGreaterThan(500);
  await spin.click();
  await expect(spin).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '复位' }).click();
  await expect(spin).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: '返回首页' }).click();
  await page.getByRole('button', { name: '设置' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: '关闭' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('desktop keyboard opens help and returns focus to its trigger', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const settings = page.getByRole('button', { name: '设置' });
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '切换深色' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(settings).toBeFocused();
  await page.keyboard.press('Enter');
  const help = page.getByRole('button', { name: '操作说明' });
  const dialog = page.getByRole('dialog', { name: '操作说明' });
  const close = dialog.getByRole('button', { name: '关闭' });
  await help.focus();
  await expect(help).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(help).toBeFocused();
  await page.keyboard.press('Space');
  await expect(close).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(help).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('三维预览')).toBeFocused();
  await page.getByRole('button', { name: '预览初始场景' }).press('Enter');
  const spin = page.getByRole('button', { name: '自转' });
  await page.getByRole('button', { name: '特写' }).focus();
  await page.keyboard.press('Tab');
  await expect(spin).toBeFocused();
  await page.keyboard.press('Space');
  await expect(spin).toHaveAttribute('aria-pressed', 'true');
});

test('the production app shell reopens offline after service worker activation', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'MMDoki' })).toBeVisible();
  const logo = page.getByRole('img', { name: 'MMDoki' });
  await expect(logo).toHaveAttribute('src', '/mmdoki-wordmark.svg');
  await logo.evaluate((image: HTMLImageElement) => image.decode());
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/mmdoki-icon-violet.svg');
  const iconSizes = await page.evaluate(async () => {
    const link = (rel: string) =>
      document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)!.href;
    const manifest = await fetch(link('manifest'));
    const { icons } = (await manifest.json()) as { icons: { src: string }[] };
    const paths = [
      link('icon'),
      link('apple-touch-icon'),
      ...icons.map(({ src }) => new URL(src, manifest.url).href),
    ];
    return Promise.all(
      paths.map(async (src) => {
        const icon = new Image();
        icon.src = src;
        await icon.decode();
        return [icon.naturalWidth, icon.naturalHeight];
      }),
    );
  });
  expect(iconSizes).toEqual([
    [1254, 1254],
    [180, 180],
    [192, 192],
    [512, 512],
  ]);
  await page.getByRole('button', { name: '预览初始场景' }).click();
  await expect(page.getByRole('group', { name: '视图控制' })).toBeVisible();
  await expect.poll(() => renderedPixels(page)).toBeGreaterThan(300);
});

test('WebGL failure hides controls and retry restores a working scene', async ({
  page,
  consoleErrors,
}) => {
  await page.addInitScript(() => {
    const prototype = HTMLCanvasElement.prototype;
    const original = Object.getOwnPropertyDescriptor(prototype, 'getContext')!;
    const getContext = original.value as typeof prototype.getContext;
    Object.defineProperty(prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, options?: unknown) {
        return type.includes('webgl') ? null : getContext.call(this, type, options);
      },
    });
    window.addEventListener(
      'restore-webgl',
      () => {
        Object.defineProperty(prototype, 'getContext', original);
      },
      { once: true },
    );
  });
  await page.goto('/');
  const alert = page.getByRole('alert');
  const controls = page.getByRole('group', { name: '视图控制' });
  await expect(alert).toContainText('WebGL');
  await expect(controls).toHaveCount(0);
  expect(consoleErrors.shift()).toMatch(/^Error: WebGL not supported(?:\n|$)/);
  await page.evaluate(() => window.dispatchEvent(new Event('restore-webgl')));
  await alert.getByRole('button', { name: '重新加载' }).click();
  await expect(alert).toHaveCount(0);
  await page.getByRole('button', { name: '预览初始场景' }).click();
  await expect(controls).toBeVisible();
  await expect.poll(() => renderedPixels(page)).toBeGreaterThan(300);
  const spin = controls.getByRole('button', { name: '自转' });
  await spin.click();
  await expect(spin).toHaveAttribute('aria-pressed', 'true');
});
