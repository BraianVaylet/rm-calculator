import type { ComponentProps, ReactNode } from 'react';

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label' | 'children'> & {
  /** Obligatorio: sin texto visible, es la única etiqueta. */
  label: string;
  /** `danger` tiñe el hover (borrar). */
  tone?: 'danger';
  children: ReactNode;
};

export function IconButton({
  label,
  tone,
  type = 'button',
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={className ? `bv-icon-button ${className}` : 'bv-icon-button'}
      aria-label={label}
      data-tone={tone}
    >
      {children}
    </button>
  );
}
