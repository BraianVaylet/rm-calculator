import type { Ref } from 'react';
import { whatsappUrl } from '../domain/share';
import { buttonClass } from './Button';

/** «Enviar por WhatsApp», el primario de donde se comparte. Abre aparte: la app sigue donde estaba. */
export function WhatsAppLink({ text, ref }: { text: string; ref?: Ref<HTMLAnchorElement> }) {
  return (
    <a
      ref={ref}
      className={buttonClass(true)}
      data-variant="primary"
      href={whatsappUrl(text)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Enviar por WhatsApp
    </a>
  );
}
