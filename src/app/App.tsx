import { BRAND } from '../domain/brand';

// Shell provisorio de INF-1. El router, las guardas y el layout llegan en UI-3.
export function App() {
  return (
    <main>
      <h1>{BRAND.name}</h1>
      <p>{BRAND.tagline}</p>
    </main>
  );
}
