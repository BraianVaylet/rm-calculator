import { describe, expect, it } from 'vitest';
import firebaserc from '../../../.firebaserc?raw';
import firebaseJson from '../../../firebase.json';
import packageJson from '../../../package.json';
import { DEMO_PROJECT_ID, EMULATORS, parseFirebaseEnv } from './config';

const PROD = {
  VITE_USE_EMULATORS: 'false',
  VITE_FIREBASE_API_KEY: 'AIza-test',
  VITE_FIREBASE_AUTH_DOMAIN: 'rm.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'rm-real',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '123',
  VITE_FIREBASE_APP_ID: '1:123:web:abc',
  VITE_APP_CHECK_SITE_KEY: 'site-key',
};

describe('parseFirebaseEnv', () => {
  it('el proyecto de emuladores es el mismo que el de .firebaserc', () => {
    expect(JSON.parse(firebaserc).projects.default).toBe(DEMO_PROJECT_ID);
    expect(DEMO_PROJECT_ID).toMatch(/^demo-/);
  });

  // SEC-1: con `firebase use prod` activo, un emulador sin --project levantaría
  // con el id real. Cada script que arranca emuladores fija el demo.
  it('los scripts que levantan emuladores fijan el proyecto demo', () => {
    const scripts = Object.entries(packageJson.scripts).filter(([, cmd]) =>
      cmd.includes('firebase emulators'),
    );
    expect(scripts.length).toBeGreaterThan(0);
    for (const [name, cmd] of scripts) {
      expect(cmd, name).toContain(`--project ${DEMO_PROJECT_ID}`);
    }
  });

  it('los puertos de los emuladores son los de firebase.json', () => {
    const { auth, firestore } = firebaseJson.emulators;
    expect(EMULATORS).toEqual({
      auth: `http://${auth.host}:${auth.port}`,
      firestore: { host: firestore.host, port: firestore.port },
    });
  });

  it('en desarrollo sin .env.local usa los emuladores', () => {
    expect(parseFirebaseEnv({}, { dev: true })).toEqual({
      mode: 'emulators',
      projectId: DEMO_PROJECT_ID,
    });
  });

  it('con emuladores ignora el proyecto real de .env.local (Art. V)', () => {
    const env = parseFirebaseEnv({ ...PROD, VITE_USE_EMULATORS: 'true' }, { dev: true });
    expect(env).toEqual({ mode: 'emulators', projectId: DEMO_PROJECT_ID });
  });

  it('en producción arma las opciones y la clave de App Check', () => {
    expect(parseFirebaseEnv(PROD, { dev: false })).toEqual({
      mode: 'production',
      options: {
        apiKey: 'AIza-test',
        authDomain: 'rm.firebaseapp.com',
        projectId: 'rm-real',
        messagingSenderId: '123',
        appId: '1:123:web:abc',
      },
      appCheckSiteKey: 'site-key',
    });
  });

  it('un build de producción sin VITE_USE_EMULATORS no usa emuladores', () => {
    const { VITE_USE_EMULATORS: _, ...rest } = PROD;
    expect(parseFirebaseEnv(rest, { dev: false }).mode).toBe('production');
  });

  it('si falta una variable falla nombrando todas las que faltan', () => {
    const { VITE_FIREBASE_API_KEY: _a, VITE_APP_CHECK_SITE_KEY: _b, ...rest } = PROD;
    expect(() => parseFirebaseEnv({ ...rest, VITE_FIREBASE_APP_ID: '  ' }, { dev: false })).toThrow(
      /VITE_FIREBASE_API_KEY.*VITE_FIREBASE_APP_ID.*VITE_APP_CHECK_SITE_KEY.*\.env\.example/,
    );
  });

  it('rechaza un valor de VITE_USE_EMULATORS que no sea true o false', () => {
    expect(() => parseFirebaseEnv({ VITE_USE_EMULATORS: 'si' }, { dev: true })).toThrow(
      /VITE_USE_EMULATORS/,
    );
  });
});
