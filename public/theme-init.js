// Anti-parpadeo (spec 007 tech §2, design-system/04-implementacion.md).
// Corre síncrono en <head>, antes del bundle y del primer pintado: aplica tema,
// theme-color y acento guardados. La matemática del acento es copia literal de
// src/domain/accent.ts; src/app/themeInit.test.ts verifica la paridad.
(() => {
  const ACCENTS = {
    blue: '#33658a',
    sky: '#86bbd8',
    olive: '#758e4f',
    amber: '#f6ae2d',
    orange: '#f26419',
    magenta: '#b5278c',
  };
  const THEME_COLOR = { light: '#ffffff', dark: '#0a0a0a' };
  const RAISED = { light: '#f4f4f5', dark: '#1e1e21' };
  const INK_DARK = '#0a0a0a';
  const INK_LIGHT = '#ffffff';
  const MIN_TEXT_CONTRAST = 4.5;
  const INK_STEPS = 100;

  function toRgb(hex) {
    const n = Number.parseInt(hex.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function toHex(rgb) {
    return `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  }

  function mix(a, b, t) {
    const ca = toRgb(a);
    const cb = toRgb(b);
    return toHex(ca.map((c, i) => Math.round(c + (cb[i] - c) * t)));
  }

  function luminance(hex) {
    const [r, g, b] = toRgb(hex).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(a, b) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  function inkFor(color, target, background) {
    for (let i = 0; i <= INK_STEPS; i++) {
      const candidate = mix(color, target, i / INK_STEPS);
      if (contrastRatio(candidate, background) >= MIN_TEXT_CONTRAST) return candidate;
    }
    return target;
  }

  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return undefined;
    }
  }

  // Sin almacenamiento (modo privado estricto) no hay preferencia confiable:
  // claro y azul, como el HTML servido.
  const storedTheme = read('bv-theme');
  const storedAccent = read('bv-accent');
  let theme = 'light';
  if (storedTheme === 'light' || storedTheme === 'dark') {
    theme = storedTheme;
  } else if (storedTheme === null && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    theme = 'dark';
  }
  const light = theme === 'light';

  const base = Object.hasOwn(ACCENTS, storedAccent) ? ACCENTS[storedAccent] : ACCENTS.blue;
  const accent = light ? base : mix(base, '#ffffff', 0.1);
  const softAlpha = Math.round((light ? 0.16 : 0.2) * 255)
    .toString(16)
    .padStart(2, '0');

  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.setProperty('--accent', accent);
  root.style.setProperty(
    '--accent-strong',
    light ? mix(accent, '#000000', 0.16) : mix(accent, '#ffffff', 0.18),
  );
  root.style.setProperty(
    '--accent-ink',
    inkFor(accent, light ? '#000000' : '#ffffff', RAISED[theme]),
  );
  root.style.setProperty('--accent-soft', `${accent}${softAlpha}`);
  root.style.setProperty(
    '--on-accent',
    contrastRatio(INK_DARK, accent) >= contrastRatio(INK_LIGHT, accent) ? INK_DARK : INK_LIGHT,
  );

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLOR[theme]);

  // Barras del sistema con el tema (MEJ-A4). `color-scheme` le dice al navegador
  // (y a Android) qué tema usa la página. El iPhone instalado lee el estilo de su
  // barra al abrir la app: `default` = barra clara, `black` = barra oscura.
  root.style.colorScheme = theme;
  const BAR = 'apple-mobile-web-app-status-bar-style';
  let bar = document.querySelector(`meta[name="${BAR}"]`);
  if (!bar) {
    bar = document.createElement('meta');
    bar.setAttribute('name', BAR);
    document.head.appendChild(bar);
  }
  bar.setAttribute('content', light ? 'default' : 'black');
})();
