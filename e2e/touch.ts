import type { Page } from '@playwright/test';

export async function touch(page: Page) {
  const session = await page.context().newCDPSession(page);
  // Playwright's hasTouch reports one contact. Babylon sizes its pointer
  // slots from navigator.maxTouchPoints when the engine is constructed.
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  return async (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    ...points: number[][]
  ) => {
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
