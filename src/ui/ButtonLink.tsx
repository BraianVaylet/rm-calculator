import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import { type ButtonSize, type ButtonVariant, buttonClass } from './Button';

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
};

// Navegación con aspecto de Button (design-system/components/Button).
export function ButtonLink({
  variant = 'secondary',
  size = 'md',
  full = false,
  className,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      {...rest}
      className={buttonClass(full, typeof className === 'string' ? className : undefined)}
      data-variant={variant}
      data-size={size === 'md' ? undefined : size}
    />
  );
}
