import { describe, expect, it } from 'vitest';
import { accessCodeText, invitationText, whatsappUrl } from './share';

const INVITATION =
  "Sumate a RM DN'T-QT., la app del box para registrar tus RMs y saber cuánto cargar: https://rm-calculator-bv.web.app";

describe('mensajes para compartir (specs 015 y 016)', () => {
  it('ACC-A16: el código de acceso va con el comentario y la dirección, cada uno en su línea', () => {
    expect(accessCodeText({ code: 'BOX234', message: 'Cuota de enero.\nPagan hasta el 10.' })).toBe(
      "Código de acceso de RM DN'T-QT.: BOX234\nCuota de enero.\nPagan hasta el 10.\nhttps://rm-calculator-bv.web.app",
    );
  });

  it('ACC-A16: sin comentario no queda una línea vacía', () => {
    expect(accessCodeText({ code: 'BOX234', message: null })).toBe(
      "Código de acceso de RM DN'T-QT.: BOX234\nhttps://rm-calculator-bv.web.app",
    );
  });

  it.each([
    [null, INVITATION],
    [{ code: 'BOX234', message: null }, `${INVITATION}\nCódigo de acceso: BOX234`],
    [
      { code: 'BOX234', message: 'Cuota de enero.' },
      `${INVITATION}\nCódigo de acceso: BOX234\nCuota de enero.`,
    ],
  ])('ACC-A14: la invitación suma el código y el comentario: %j', (access, text) => {
    expect(invitationText(access)).toBe(text);
  });

  it('USO-A22: la dirección de WhatsApp lleva el texto entero, sin destinatario', () => {
    const text = 'Peso & reps #1: 100 % + ñ\nhttps://rm-calculator-bv.web.app';
    const url = new URL(whatsappUrl(text));
    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect([...url.searchParams]).toEqual([['text', text]]);
    expect(url.hash).toBe('');
  });
});
