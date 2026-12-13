import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icons';

type AlertProps = {
  tone?: 'danger' | 'ok';
  /** Por defecto `alert` (error) o `check` (ok); `zap` para dolor. */
  icon?: IconName;
  /** role="alert": cuando el mensaje aparece como respuesta a una acción. */
  announce?: boolean;
  children: ReactNode;
};

// Error de API o de submit arriba de un formulario. El error de un campo va en Field.
export function Alert({ tone = 'danger', icon, announce = false, children }: AlertProps) {
  return (
    <div
      className="bv-alert"
      data-tone={tone === 'ok' ? 'ok' : undefined}
      role={announce ? 'alert' : undefined}
    >
      <Icon name={icon ?? (tone === 'ok' ? 'check' : 'alert')} />
      <div>{children}</div>
    </div>
  );
}
