import { techniqueImageFor } from '../domain/exercises';

// Vite resuelve cada WebP a una URL con hash (caché larga). Eager: son diez
// strings; las imágenes recién se piden al abrir el modal (`loading="lazy"`).
const URLS = import.meta.glob<string>('../assets/exercises/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** URL de la imagen de técnica del ejercicio (EJE-A21), o `null` si no tiene. */
export function techniqueImageUrl(name: string): string | null {
  const asset = techniqueImageFor(name);
  return asset ? (URLS[`../assets/exercises/${asset}.webp`] ?? null) : null;
}
