import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icons';

type EmptyStateProps = {
  icon: IconName;
  /** El hecho. */
  title: string;
  /** Qué hacer. */
  text: string;
  /** Obligatoria: el vacío siempre ofrece la salida. */
  action: ReactNode;
};

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="bv-empty">
      <Icon name={icon} />
      <h2 className="bv-empty__title">{title}</h2>
      <p className="bv-empty__text">{text}</p>
      {action}
    </div>
  );
}
