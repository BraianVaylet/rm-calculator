import { test as base, type ConsoleMessage, expect, type Page } from '@playwright/test';

// INF-5: `vite preview` sirve la CSP de producción. Cada test falla si alguna página del
// contexto (popups incluidos) reporta una violación: Chromium las loguea como error.
export const test = base.extend({
  page: async ({ page }, use) => {
    const violations: string[] = [];
    const watch = (target: Page) =>
      target.on('console', (message: ConsoleMessage) => {
        if (message.type() === 'error' && /Content Security Policy/i.test(message.text())) {
          violations.push(`${target.url()}: ${message.text()}`);
        }
      });
    watch(page);
    page.context().on('page', watch);

    await use(page);

    expect(violations, 'violaciones de CSP').toEqual([]);
  },
});

export { expect };
