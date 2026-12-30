// Textos de marca en un único lugar (DEC-8, 2026-12-23: «RM DN'T-QT.», con el punto). El manifest,
// el <title> y el header salen de acá.
export const BRAND = {
  name: "RM DN'T-QT.",
  tagline: 'Tus RMs y cargas, listos para entrenar.',
  /** Segundo renglón de la pantalla de inicio (MEJ-A14). */
  motto: 'ES UNA PROMESA',
  /**
   * Dirección pública, sin barra final. La llevan la vista previa del link (USO-A19), el QR
   * y el mensaje para compartir (USO-A21): es fija aunque la app se abra desde otro lado.
   * Si cambia, hay que regenerar el QR: `node scripts/generate-qr.mjs`.
   * La de Firebase (`*.web.app`) sigue sirviendo la misma app (INF-6).
   */
  url: 'https://rmdontquit.site',
} as const;

/** El box dueño de la app (DEC-9): el aviso y los contactos de «Tu cuenta», y el logo del pie. */
export const BOX = {
  name: "Don't Quit",
  admin: 'Rocio Boxall',
  instagram: {
    handle: '@dontquit.bahiablanca',
    url: 'https://www.instagram.com/dontquit.bahiablanca/?hl=es-la',
  },
  /** La plataforma de entrenamiento del box. */
  program: {
    name: "Don't Quit Program",
    host: 'dontquitprogram.com',
    url: 'https://dontquitprogram.com/',
  },
} as const;

/**
 * Geometría del logo (MEJ-A13): los dedos cruzados de EmojiOne Monotone
 * (CC BY 4.0, JoyPixels), espejados, girados -15° y en contorno de un solo grosor.
 * La usan el componente `Logo`, la pantalla de inicio de index.html y
 * `scripts/generate-icons.mjs` (íconos, imagen de la vista previa y las dos versiones de
 * design-system).
 */
export const LOGO = {
  viewBox: '-2.9 -2.5 69 69',
  transform: 'rotate(-15 32 32) translate(64 0) scale(-1 1)',
  strokeWidth: 2.2,
  paths: [
    'M21.4 22.1L14.1 8.4C12.6 5.4 15.2 3 18.2 3C20.3 3 22 4.2 22.9 6L24.9 9.2',
    'M29.1 31.6L31 21L34.2 26.4L34.5 33.2',
    'M31 21L33.5 11.2C34.3 8.2 32.2 5.5 29.5 5.5C27.6 5.5 26 6.7 25.4 8.6L21.4 22.1L17.2 34.5C16 38 14.8 40.5 14.8 45C14.8 54 23 60.8 33.7 60.8C43 60.8 48.6 56 49.7 49.5C50.3 46 50.4 42.5 50.6 40',
    'M50.6 40L51.1 32C51.3 29 49.4 26.8 47 26.8C44.8 26.8 43.6 28.6 43.5 30L43.1 36.2C43 38.8 44.7 40.6 46.9 40.7C48.4 40.8 49.8 40.4 50.6 40',
    'M34.2 26.4C34.6 23.4 36.8 21.4 39.5 21.4C42.2 21.4 44.2 23.4 44.2 26L44.2 27.6',
    'M43.1 35.5C42.6 37.4 41.3 38.2 39.7 38.3',
    'M17.6 36.2C21.5 33.6 24 32.6 26.3 32.3C29.5 31.8 33.5 33.4 36.2 33.6C37.2 33.7 38.1 34.4 38.3 35.4C38.6 37 37.6 38.7 35.8 39.5C33 40.8 30.5 40.1 28.7 40.3L25.6 43.7L25.5 46.3',
    'M30.4 41C35.2 42.6 38.9 47 38.9 52.3',
    'M37.8 45C38.6 42.6 40.6 41.3 43 41.4',
  ],
} as const;
