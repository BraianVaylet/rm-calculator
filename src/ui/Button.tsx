import type { ComponentProps, MouseEvent } from 'react';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  /** `md` (44px) es el estándar; `lg` solo cierra un formulario o flota como CTA. */
  size?: ButtonSize;
  full?: boolean;
  /** Acción en curso: aria-disabled (sigue enfocable), spinner antes del texto y sin disparar. */
  loading?: boolean;
};

export function buttonClass(full: boolean, className?: string) {
  return ['bv-button', full && 'bv-button--full', className].filter(Boolean).join(' ');
}

export function Button({
  variant = 'secondary',
  size = 'md',
  full = false,
  loading = false,
  type = 'button',
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // Frena también el clic sintético del Enter en un campo: sin esto, un submit
    // en carga reenvía el formulario.
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...rest}
      type={type}
      className={buttonClass(full, className)}
      data-variant={variant}
      data-size={size === 'md' ? undefined : size}
      aria-disabled={loading ? true : rest['aria-disabled']}
      onClick={handleClick}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
