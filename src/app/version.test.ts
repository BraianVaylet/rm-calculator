import { describe, expect, it } from 'vitest';
import pkg from '../../package.json' with { type: 'json' };
import { APP_VERSION } from './version';

describe('versión de la app (CTA-A11)', () => {
  it('CTA-A11: APP_VERSION es la versión de package.json', () => {
    expect(APP_VERSION).toBe(pkg.version);
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('no es la de un proyecto sin publicar (spec 011 tech §3)', () => {
    expect(pkg.version).not.toBe('0.0.0');
  });
});
