import { type ReactNode, useId } from 'react';
import { Link } from 'react-router';
import { Icon, type IconName } from './Icons';

type ActionRowProps = {
  icon: IconName;
  title: string;
  /** Para qué es, o el dato al que lleva (una cuenta, una dirección). */
  hint: string;
} & (
  | { /** Pantalla de la app. */ to: string }
  | { /** Fuera de la app. */ href: string; newTab?: boolean }
  | { onClick: () => void /** El toque abre otra pestaña. */; newTab?: boolean }
);

/**
 * Fila de un grupo de «Tu cuenta» (CTA-A13): ícono, título y una línea que dice para qué es.
 * El nombre accesible es solo el título; la línea va como descripción.
 */
export function ActionRow({ icon, title, hint, ...action }: ActionRowProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const hintId = `${id}-hint`;
  const newTab = 'newTab' in action && action.newTab === true;

  const shared = {
    className: 'bv-action',
    'aria-labelledby': titleId,
    'aria-describedby': hintId,
  };
  const content: ReactNode = (
    <>
      <Icon name={icon} size={20} />
      <span className="bv-action__text">
        <span className="bv-action__title" id={titleId}>
          {title}
        </span>
        <span className="bv-action__hint" id={hintId}>
          {hint}
          {newTab && (
            <>
              {hint.endsWith('.') && ' '}
              <span className="bv-sr-only">
                {hint.endsWith('.') ? '' : '. '}Se abre en otra pestaña.
              </span>
            </>
          )}
        </span>
      </span>
      <Icon name={newTab ? 'external-link' : 'chevron-right'} size={18} />
    </>
  );

  if ('to' in action) {
    return (
      <Link {...shared} to={action.to}>
        {content}
      </Link>
    );
  }
  if ('href' in action) {
    return (
      <a
        {...shared}
        href={action.href}
        {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}
      >
        {content}
      </a>
    );
  }
  return (
    <button {...shared} type="button" onClick={action.onClick}>
      {content}
    </button>
  );
}
