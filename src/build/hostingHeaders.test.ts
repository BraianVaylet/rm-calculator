import { describe, expect, it } from 'vitest';
import firebaseJson from '../../firebase.json';
import {
  globalHeaders,
  type HostingConfig,
  headersFor,
  parseCsp,
  withEmulatorOrigins,
} from './hostingHeaders';

// INF-5 (specs/000-fundaciones/inf-5.md). El firebase.json real, no una copia.
const hosting = firebaseJson.hosting as HostingConfig;

const csp = () => parseCsp(globalHeaders(hosting)['Content-Security-Policy'] ?? '');

describe('firebase.json · CSP (000 tech §8)', () => {
  it('deny por defecto y nada de plugins, bases ni frames ajenos', () => {
    expect(csp()).toMatchObject({
      'default-src': ["'self'"],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'none'"],
      'worker-src': ["'self'"],
      'manifest-src': ["'self'"],
    });
  });

  it('scripts propios, el de Auth para Google y el de reCAPTCHA de App Check', () => {
    expect(csp()['script-src']).toEqual([
      "'self'",
      'https://apis.google.com',
      'https://www.google.com/recaptcha/',
      'https://www.gstatic.com/recaptcha/',
    ]);
  });

  it('conexiones solo a Auth, Firestore y App Check', () => {
    expect(csp()['connect-src']).toEqual([
      "'self'",
      'https://identitytoolkit.googleapis.com',
      'https://securetoken.googleapis.com',
      'https://firestore.googleapis.com',
      'https://content-firebaseappcheck.googleapis.com',
      'https://www.google.com/recaptcha/',
      // Ping de uso del script de Google que carga Auth (lo encontró la E2E). URL exacta.
      'https://apis.google.com/js/gen_204',
    ]);
  });

  it('frames: el de Auth vive en el mismo dominio (authDomain) y los de reCAPTCHA', () => {
    expect(csp()['frame-src']).toEqual([
      "'self'",
      'https://www.google.com/recaptcha/',
      'https://recaptcha.google.com/recaptcha/',
    ]);
  });

  it('estilos, imágenes y fuentes del propio origen', () => {
    expect(csp()).toMatchObject({
      'style-src': ["'self'", "'unsafe-inline'"],
      // Sin red, el WebChannel de Firestore prueba la conectividad cargando esa imagen
      // (lo encontró la E2E de INF-5). URL exacta, no el dominio.
      'img-src': ["'self'", 'data:', 'https://www.google.com/images/cleardot.gif'],
      'font-src': ["'self'"],
    });
  });

  it('ninguna directiva con comodines, eval ni http', () => {
    const sources = Object.values(csp()).flat();
    expect(sources.filter((s) => s.includes('*') || s.startsWith('http:'))).toEqual([]);
    expect(sources).not.toContain("'unsafe-eval'");
  });
});

describe('firebase.json · cabeceras de seguridad', () => {
  it('nosniff, referrer, frames, permisos y opener compatible con el popup de Google', () => {
    expect(globalHeaders(hosting)).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
      // `same-origin` cortaría la comunicación con el popup de signInWithPopup.
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    });
  });
});

describe('firebase.json · caché por tipo de archivo', () => {
  it('por defecto no-cache: index.html reescrito, sw.js, manifest y theme-init.js', () => {
    expect(globalHeaders(hosting)['Cache-Control']).toBe('no-cache');
  });

  it('`**` va primero: en reglas que se pisan gana la posterior (verificado en el emulador)', () => {
    expect(hosting.headers?.map((rule) => rule.source)).toEqual(['**', '/assets/**', '/icons/**']);
  });

  it('assets con hash: un año, immutable', () => {
    expect(headersFor(hosting, '/assets/**')).toEqual({
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
  });

  it('íconos sin hash: un día, revalidando', () => {
    expect(headersFor(hosting, '/icons/**')).toEqual({
      'Cache-Control': 'public, max-age=86400, must-revalidate',
    });
  });
});

describe('firebase.json · rewrites', () => {
  it('SPA: toda ruta desconocida sirve index.html', () => {
    expect(hosting.rewrites).toEqual([{ source: '**', destination: '/index.html' }]);
  });
});

describe('parseCsp', () => {
  it('separa directivas y fuentes, tolerando espacios de más', () => {
    expect(parseCsp(" default-src 'self';  img-src 'self'  data: ; ")).toEqual({
      'default-src': ["'self'"],
      'img-src': ["'self'", 'data:'],
    });
  });
});

describe('withEmulatorOrigins', () => {
  it('suma los orígenes a connect-src y frame-src (iframe del emulador de Auth) y nada más', () => {
    const headers = withEmulatorOrigins(
      {
        'Content-Security-Policy':
          "default-src 'self'; connect-src 'self' https://a.test; frame-src 'self'; script-src 'self'",
        X: '1',
      },
      ['http://127.0.0.1:9099'],
    );
    expect(headers.X).toBe('1');
    expect(parseCsp(headers['Content-Security-Policy'] ?? '')).toEqual({
      'default-src': ["'self'"],
      'connect-src': ["'self'", 'https://a.test', 'http://127.0.0.1:9099'],
      'frame-src': ["'self'", 'http://127.0.0.1:9099'],
      'script-src': ["'self'"],
    });
  });

  it('no muta las cabeceras recibidas', () => {
    const original = { 'Content-Security-Policy': "connect-src 'self'" };
    withEmulatorOrigins(original, ['http://x.test']);
    expect(original['Content-Security-Policy']).toBe("connect-src 'self'");
  });
});
