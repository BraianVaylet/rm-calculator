import { type ReactNode, useEffect, useRef } from 'react';
import { Logo } from './Logo';

type AuthLayoutProps = {
  title: string;
  subtitle?: string;
  /** Link cruzado a la otra pantalla de auth. */
  footer?: ReactNode;
  /** Enfoca el título al montar: un cambio de estado que reemplaza la pantalla (Recover enviado). */
  focusTitle?: boolean;
  children: ReactNode;
};

// Login, registro y recuperación: sin header, columna centrada vertical.
export function AuthLayout({ title, subtitle, footer, focusTitle, children }: AuthLayoutProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) titleRef.current?.focus();
  }, [focusTitle]);

  return (
    <main className="bv-auth">
      <div className="bv-auth__head">
        <Logo size="lg" />
        <h1 ref={titleRef} className="bv-auth__title" tabIndex={focusTitle ? -1 : undefined}>
          {title}
        </h1>
        {subtitle && <p className="bv-auth__subtitle">{subtitle}</p>}
      </div>
      {children}
      {footer && <p className="bv-auth__footer">{footer}</p>}
    </main>
  );
}
