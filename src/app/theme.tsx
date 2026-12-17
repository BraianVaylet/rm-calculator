import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { type AccentId, deriveAccent, parseAccentId, type Theme } from '../domain/accent';
import { readPref, writePref } from './storage';

// Spec 007 tech §3. El primer pintado lo resuelve public/theme-init.js; acá se
// lee lo que dejó aplicado y se maneja el cambio en vivo.

const THEME_COLOR: Record<Theme, string> = { light: '#ffffff', dark: '#0a0a0a' };

type ThemeContextValue = {
  theme: Theme;
  accent: AccentId;
  toggle: () => void;
  setAccent: (id: AccentId) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function appliedTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyAccent(id: AccentId, theme: Theme) {
  const derived = deriveAccent(id, theme);
  const style = document.documentElement.style;
  style.setProperty('--accent', derived.accent);
  style.setProperty('--accent-strong', derived.accentStrong);
  style.setProperty('--accent-ink', derived.accentInk);
  style.setProperty('--accent-soft', derived.accentSoft);
  style.setProperty('--on-accent', derived.onAccent);
}

/** Estilo de la barra de estado del iPhone instalado (MEJ-A4): la lee al abrir la app. */
const IOS_STATUS_BAR: Record<Theme, string> = { light: 'default', dark: 'black' };
const IOS_STATUS_BAR_META = 'apple-mobile-web-app-status-bar-style';

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  // MEJ-A4: theme-color (barras de Android) y color-scheme siguen al tema elegido.
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  let bar = document.querySelector(`meta[name="${IOS_STATUS_BAR_META}"]`);
  if (!bar) {
    bar = document.createElement('meta');
    bar.setAttribute('name', IOS_STATUS_BAR_META);
    document.head.append(bar);
  }
  bar.setAttribute('content', IOS_STATUS_BAR[theme]);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(appliedTheme);
  const [accent, setAccentState] = useState<AccentId>(() => parseAccentId(readPref('bv-accent')));

  // Se guarda solo lo que la persona elige: montar no fija la preferencia del
  // sistema, que sigue mandando hasta el primer cambio (APA-A1).
  const toggle = useCallback(() => {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    applyAccent(accent, next);
    writePref('bv-theme', next);
    setTheme(next);
  }, [theme, accent]);

  const setAccent = useCallback(
    (id: AccentId) => {
      applyAccent(id, theme);
      writePref('bv-accent', id);
      setAccentState(id);
    },
    [theme],
  );

  const value = useMemo(
    () => ({ theme, accent, toggle, setAccent }),
    [theme, accent, toggle, setAccent],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme necesita un ThemeProvider arriba');
  return value;
}
