import type { FirebaseOptions } from 'firebase/app';
import * as z from 'zod/mini';
import { BRAND } from '../../domain/brand';

// Configuración del cliente Firebase desde import.meta.env (DATA-2). Pura:
// recibe las variables y devuelve qué inicializar, o falla con un mensaje que
// dice qué falta.

/** Único proyecto de desarrollo y tests: el prefijo demo- no puede tocar recursos reales. */
export const DEMO_PROJECT_ID = 'demo-rm-calculator';

/** Igual que firebase.json (lo verifica config.test.ts). */
export const EMULATORS = {
  auth: 'http://127.0.0.1:9099',
  firestore: { host: '127.0.0.1', port: 8080 },
} as const;

export type FirebaseEnv =
  | { mode: 'emulators'; projectId: string }
  | { mode: 'production'; options: FirebaseOptions; appCheckSiteKey: string };

type RawEnv = Record<string, string | boolean | undefined>;

const required = z.string().check(z.trim(), z.minLength(1));

const productionSchema = z.object({
  VITE_FIREBASE_API_KEY: required,
  VITE_FIREBASE_AUTH_DOMAIN: required,
  VITE_FIREBASE_PROJECT_ID: required,
  VITE_FIREBASE_MESSAGING_SENDER_ID: required,
  VITE_FIREBASE_APP_ID: required,
  VITE_APP_CHECK_SITE_KEY: required,
});

function wantsEmulators(env: RawEnv, dev: boolean): boolean {
  const value = env.VITE_USE_EMULATORS;
  if (value === undefined || value === '') return dev;
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  throw new Error(`VITE_USE_EMULATORS tiene que ser true o false (vale "${String(value)}").`);
}

/**
 * La app se abre desde dos direcciones (INF-6): la pública y la de Firebase, que siguen usando
 * las PWA ya instaladas. La CSP y el redirect de Google piden que `authDomain` sea la misma que
 * se abrió. Una dirección desconocida no está autorizada en Google: usa la configurada.
 */
function authDomainFor(host: string | undefined, configured: string): string {
  const publicHost = new URL(BRAND.url).host;
  return host === publicHost ? publicHost : configured;
}

/** `host` es la dirección que abrió el usuario (`window.location.host`). */
export function parseFirebaseEnv(
  env: RawEnv,
  { dev, host }: { dev: boolean; host?: string },
): FirebaseEnv {
  // Con emuladores el proyecto es siempre el demo, aunque .env.local traiga el real.
  if (wantsEmulators(env, dev)) return { mode: 'emulators', projectId: DEMO_PROJECT_ID };

  const result = productionSchema.safeParse(env);
  if (!result.success) {
    const missing = Object.keys(productionSchema.shape).filter((key) =>
      result.error.issues.some((issue) => issue.path[0] === key),
    );
    throw new Error(
      `Falta configuración de Firebase: ${missing.join(', ')}. Copiá .env.example a .env.local y completalo (INF-3).`,
    );
  }
  const v = result.data;
  return {
    mode: 'production',
    options: {
      apiKey: v.VITE_FIREBASE_API_KEY,
      authDomain: authDomainFor(host, v.VITE_FIREBASE_AUTH_DOMAIN),
      projectId: v.VITE_FIREBASE_PROJECT_ID,
      messagingSenderId: v.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: v.VITE_FIREBASE_APP_ID,
    },
    appCheckSiteKey: v.VITE_APP_CHECK_SITE_KEY,
  };
}
