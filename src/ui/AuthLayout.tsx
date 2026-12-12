import type { ReactNode } from 'react';
import { Logo } from './Logo';

type AuthLayoutProps = {
  title: string;
  subtitle?: string;
  /** Link cruzado a la otra pantalla de auth. */
  footer?: ReactNode;
  children: ReactNode;
};

// Login, registro y recuperación: sin header, columna centrada vertical.
export function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <main className="bv-auth">
      <div className="bv-auth__head">
        <Logo size="lg" />
        <h1 className="bv-auth__title">{title}</h1>
        {subtitle && <p className="bv-auth__subtitle">{subtitle}</p>}
      </div>
      {children}
      {footer && <p className="bv-auth__footer">{footer}</p>}
    </main>
  );
}
