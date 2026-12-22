import '@testing-library/jest-dom/vitest';
import './dialog';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom no lo implementa y avisa por consola; ScrollRestoration lo llama al navegar.
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  localStorage.clear();
});
