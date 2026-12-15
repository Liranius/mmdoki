import { test as base, expect } from '@playwright/test';

// Collect errors across navigation and offline reloads. Only the WebGL test
// consumes its one expected console error. Uncaught exceptions always fail.
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const exceptions: Error[] = [];
      const errors: string[] = [];
      page.on('pageerror', (error) => exceptions.push(error));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await use(errors);
      expect(exceptions, 'Uncaught browser exceptions').toEqual([]);
      expect(errors, 'Unexpected console errors').toEqual([]);
    },
    { auto: true },
  ],
});
