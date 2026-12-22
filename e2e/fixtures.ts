import {
  type BrowserContext,
  test as base,
  type ConsoleMessage,
  expect,
  type Page,
} from '@playwright/test';

type Options = {
  /**
   * INS-A1 (FE-25): con UA de iPhone el aviso «Instalá la app» se abre al
   * entrar y deja la página inerte. Los specs que no tratan de eso lo arrancan
   * silenciado, como quien marcó «No volver a preguntar»; install.spec.ts lo deja salir.
   */
  silenceInstallPrompt: boolean;
};

type Fixtures = {
  /** Abre la app en otro dispositivo: sin nada de lo guardado en `page`. */
  openDevice: () => Promise<Page>;
};

const silence = (context: BrowserContext) =>
  context.addInitScript(() => {
    localStorage.setItem('bv-install-never', '1');
  });

// INF-5: `vite preview` sirve la CSP de producción. Cada test falla si alguna página del
// contexto (popups incluidos) reporta una violación: Chromium las loguea como error.
export const test = base.extend<Options & Fixtures>({
  silenceInstallPrompt: [true, { option: true }],
  page: async ({ page, silenceInstallPrompt }, use) => {
    if (silenceInstallPrompt) await silence(page.context());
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
  openDevice: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async () => {
      const context = await browser.newContext();
      contexts.push(context);
      await silence(context);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },
});

export { expect };
