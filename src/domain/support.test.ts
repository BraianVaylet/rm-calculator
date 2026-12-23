import { describe, expect, it } from 'vitest';
import { BRAND } from './brand';
import { supportWhatsAppUrl } from './support';

describe('Pedir ayuda (CTA-A15)', () => {
  it('WhatsApp abre el chat con ese número, escrito de cualquier forma, y el saludo', () => {
    const url = new URL(supportWhatsAppUrl('+54 9 11 0000-0000', { version: '1.2.3' }));
    expect(url.origin + url.pathname).toBe('https://wa.me/5491100000000');
    expect(url.searchParams.get('text')).toBe(
      `Hola, necesito ayuda con ${BRAND.name} (versión 1.2.3).`,
    );
  });
});
