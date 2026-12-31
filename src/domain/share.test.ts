import { describe, expect, it } from 'vitest';
import {
  accessCodeText,
  athleteInvitationText,
  invitationText,
  markPostText,
  type SharedMark,
  whatsappUrl,
} from './share';

const INVITATION =
  "Sumate a RM DN'T-QT., la app del box para registrar tus RMs y saber cuánto cargar: https://rmdontquit.site";

describe('mensajes para compartir (specs 015 y 016)', () => {
  it('ACC-A16: el código de acceso va con el comentario y la dirección, cada uno en su línea', () => {
    expect(accessCodeText({ code: 'BOX234', message: 'Cuota de enero.\nPagan hasta el 10.' })).toBe(
      "Código de acceso de RM DN'T-QT.: BOX234\nCuota de enero.\nPagan hasta el 10.\nhttps://rmdontquit.site",
    );
  });

  it('ACC-A16: sin comentario no queda una línea vacía', () => {
    expect(accessCodeText({ code: 'BOX234', message: null })).toBe(
      "Código de acceso de RM DN'T-QT.: BOX234\nhttps://rmdontquit.site",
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

  it('COM-A3: la del atleta no lleva el código: manda a pedírselo a la profe', () => {
    expect(athleteInvitationText()).toBe(`${INVITATION}\nPedile el código de acceso a la profe.`);
  });

  it('USO-A22: la dirección de WhatsApp lleva el texto entero, sin destinatario', () => {
    const text = 'Peso & reps #1: 100 % + ñ\nhttps://rmdontquit.site';
    const url = new URL(whatsappUrl(text));
    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect([...url.searchParams]).toEqual([['text', text]]);
    expect(url.hash).toBe('');
  });
});

describe('texto para publicar una marca (COM-A8)', () => {
  const mark: SharedMark = {
    name: 'Snatch',
    gimnastico: false,
    value: 70,
    gain: null,
    fresh: false,
  };

  it.each<[string, Partial<SharedMark>, string]>([
    [
      'RM nuevo',
      { fresh: true, gain: 5 },
      '¡Nuevo RM! 70 kg en Snatch, 5 kg más que mi mejor marca. Gracias @dontquit.bahiablanca #DontQuit #NuevoRM #CrossFit',
    ],
    [
      'primer RM',
      { fresh: true },
      '¡Nuevo RM! 70 kg en Snatch. Gracias @dontquit.bahiablanca #DontQuit #NuevoRM #CrossFit',
    ],
    [
      'marca nueva, gimnástico',
      { name: 'Dominadas', gimnastico: true, value: 12, fresh: true, gain: 2 },
      '¡Nueva marca! 12 reps en Dominadas, 2 reps más que mi mejor marca. Gracias @dontquit.bahiablanca #DontQuit #NuevaMarca #CrossFit',
    ],
    [
      'en singular',
      { name: 'Muscle-up', gimnastico: true, value: 2, fresh: true, gain: 1 },
      '¡Nueva marca! 2 reps en Muscle-up, 1 rep más que mi mejor marca. Gracias @dontquit.bahiablanca #DontQuit #NuevaMarca #CrossFit',
    ],
    [
      'en cualquier momento, con coma decimal',
      { value: 72.5 },
      'Mi RM de Snatch: 72,5 kg, y voy por más. Gracias @dontquit.bahiablanca #DontQuit #RM #CrossFit',
    ],
    [
      'en cualquier momento, gimnástico',
      { name: 'Muscle-up', gimnastico: true, value: 1 },
      'Mi máximo de Muscle-up: 1 rep, y voy por más. Gracias @dontquit.bahiablanca #DontQuit #CrossFit',
    ],
  ])('%s', (_case, extra, expected) => {
    expect(markPostText({ ...mark, ...extra })).toBe(expected);
  });
});
