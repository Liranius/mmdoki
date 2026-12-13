import { expect, test, type Page } from '@playwright/test';

// Sample one frame after Babylon renders, before WebGL clears its drawing buffer.
function renderedPixels(page: Page) {
  return page.locator('canvas').evaluate(
    (canvas: HTMLCanvasElement) =>
      new Promise<number>((resolve) => {
        requestAnimationFrame(() => {
          const sample = document.createElement('canvas');
          sample.width = sample.height = 96;
          const context = sample.getContext('2d')!;
          context.drawImage(canvas, 0, 0, 96, 96);
          const data = context.getImageData(0, 0, 96, 96).data;
          let count = 0;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i]! > 200) count++;
          }
          resolve(count);
        });
      }),
  );
}

test('mobile viewport renders a solid object and toggles the scene controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const spin = page.getByRole('button', { name: '自转' });
  await expect(spin).toBeVisible();
  const grid = page.getByRole('button', { name: '网格' });
  await grid.click();
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => renderedPixels(page)).toBeGreaterThan(500);
  await page.getByRole('button', { name: '线框' }).click();
  await expect.poll(() => renderedPixels(page)).toBeLessThan(500);
  await spin.click();
  await expect(spin).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '复位' }).click();
  await expect(spin).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: '操作说明' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: '关闭' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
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
  await expect(page.getByRole('group', { name: '视图控制' })).toBeVisible();
  await expect.poll(() => renderedPixels(page)).toBeGreaterThan(300);
});

test('WebGL failure offers a retry without showing inactive controls', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('WebGL');
  await expect(page.getByRole('button', { name: '重新加载' })).toBeVisible();
  await expect(page.getByRole('group', { name: '视图控制' })).toHaveCount(0);
});
