type SkeletonProps = {
  /** Alto exacto del contenido que reemplaza, en px. */
  height: number;
  width?: number | string;
  /** `md` por defecto; `lg` si reemplaza una card, `pill` si reemplaza el disco. */
  radius?: 'md' | 'lg' | 'pill';
};

// Placeholder de primera carga (listas y pantallas). Para acciones, Spinner.
// El latido respeta prefers-reduced-motion desde bundle.css.
export function Skeleton({ height, width = '100%', radius = 'md' }: SkeletonProps) {
  return (
    <div
      className="bv-skeleton"
      style={{ height, width, borderRadius: `var(--radius-${radius})` }}
      aria-hidden="true"
    />
  );
}
