import type { ReactNode } from 'react';

type CardProps = {
  title?: string;
  titleLevel?: 2 | 3;
  /** Zona destructiva al pie de «Editar ejercicio». */
  danger?: boolean;
  children: ReactNode;
};

// Bordes, no sombras. Las cards no se anidan.
export function Card({ title, titleLevel = 2, danger = false, children }: CardProps) {
  const Heading = titleLevel === 3 ? 'h3' : 'h2';
  return (
    <section className={danger ? 'bv-card bv-card--danger' : 'bv-card'}>
      {title && <Heading className="bv-card__title">{title}</Heading>}
      {children}
    </section>
  );
}
