import { test as base, type ConsoleMessage, expect, type Page } from '@playwright/test';

type Options = {
  /**
   * APA-A12 (FE-16): en WebKit con UA de iPhone el aviso «Instalá la app» se abre al
   * entrar y deja la página inerte. Los specs que no tratan de eso lo arrancan
   * silenciado, como quien ya tocó «Ahora no»; install.spec.ts lo deja salir.
   */
  silenceInstallPrompt: boolean;
};

// INF-5: `vite preview` sirve la CSP de producción. Cada test falla si alguna página del
// contexto (popups incluidos) reporta una violación: Chromium las loguea como error.
export const test = base.extend<Options>({
  silenceInstallPrompt: [true, { option: true }],
  page: async ({ page, silenceInstallPrompt }, use) => {
    if (silenceInstallPrompt) {
      await page.context().addInitScript(() => {
        localStorage.setItem('bv-install-dismissed', String(Date.now()));
      });
    }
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
