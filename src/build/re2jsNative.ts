// REL-1: reemplazo de `re2js` en el bundle (alias en vite.config.ts).
//
// Firestore lo importa solo para evaluar sin red `like`, `regex_contains` y `regex_match` de
// los pipelines, que la app no usa, y pesa más que todo Auth. Esto cubre las tres llamadas que
// hace con el RegExp del navegador; `re2jsNative.test.ts` avisa si Firebase cambia ese uso.
// Si algún día se usan pipelines con patrones escritos por usuarios, hay que volver a `re2js`:
// RegExp no garantiza tiempo lineal.
export const RE2JS = {
  compile(pattern: string) {
    const partial = new RegExp(pattern, 'u');
    const full = new RegExp(`^(?:${pattern})$`, 'u');
    return {
      test: (text: string) => partial.test(text),
      matches: (text: string) => full.test(text),
    };
  },
};
