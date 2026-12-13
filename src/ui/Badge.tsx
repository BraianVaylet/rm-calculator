import type { ReactNode } from 'react';

type BadgeProps = {
  /** Sin tono = neutro. `accent` marca lo vigente, no lo importante. */
  tone?: 'accent' | 'danger' | 'ok';
  /** Ícono opcional de 12px antes del texto. */
  icon?: ReactNode;
  children: ReactNode;
};

// Siempre dice su estado con texto: nunca solo con el color.
export function Badge({ tone, icon, children }: BadgeProps) {
  return (
    <span className="bv-badge" data-tone={tone}>
      {icon}
      {children}
    </span>
  );
}
