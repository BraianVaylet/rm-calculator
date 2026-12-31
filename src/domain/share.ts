import { BOX, BRAND } from './brand';
import { formatNumber } from './format';

/** Lo que se comparte de un código publicado. `message`: el comentario del profe. */
type SharedAccess = { code: string; message: string | null };

const lines = (...parts: (string | null)[]) => parts.filter(Boolean).join('\n');

const INVITATION = `Sumate a ${BRAND.name}, la app del box para registrar tus RMs y saber cuánto cargar: ${BRAND.url}`;

/**
 * Para sumar a alguien al box (USO-A22, ACC-A14). El código va en su propia línea y nunca en
 * la dirección: ahí quedaría en el historial.
 */
export function invitationText(access: SharedAccess | null): string {
  return lines(INVITATION, access && `Código de acceso: ${access.code}`, access?.message ?? null);
}

/** Dónde se consigue el código cuando comparte un atleta, que no lo puede leer (COM-A3). */
export const ASK_FOR_CODE = 'Pedile el código de acceso a la profe.';

/** La invitación que manda un atleta (COM-A3): sin el código. */
export function athleteInvitationText(): string {
  return lines(INVITATION, ASK_FOR_CODE);
}

/** Para quien ya usa la app y tiene que cargar el código nuevo (ACC-A16). */
export function accessCodeText({ code, message }: SharedAccess): string {
  return lines(`Código de acceso de ${BRAND.name}: ${code}`, message, BRAND.url);
}

/** Abre WhatsApp con el texto escrito y sin destinatario: se elige ahí. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Una marca para publicar en redes (spec 019). */
export type SharedMark = {
  name: string;
  gimnastico: boolean;
  value: number;
  /** Cuánto supera a la mejor anterior; `null` si no hay con qué comparar. */
  gain: number | null;
  /** Recién cargada: cambia el título y el texto. */
  fresh: boolean;
};

/** «70 kg», «12 reps», «1 rep». */
export function markText(value: number, gimnastico: boolean): string {
  const unit = gimnastico ? (value === 1 ? 'rep' : 'reps') : 'kg';
  return `${formatNumber(value)} ${unit}`;
}

/** Texto de la publicación (COM-A8). */
export function markPostText({ name, gimnastico, value, gain, fresh }: SharedMark): string {
  const mark = markText(value, gimnastico);
  const thanks = `Gracias ${BOX.instagram.handle} #DontQuit`;
  if (!fresh) {
    return gimnastico
      ? `Mi máximo de ${name}: ${mark}, y voy por más. ${thanks} #CrossFit`
      : `Mi RM de ${name}: ${mark}, y voy por más. ${thanks} #RM #CrossFit`;
  }
  const more = gain === null ? '' : `, ${markText(gain, gimnastico)} más que mi mejor marca`;
  return gimnastico
    ? `¡Nueva marca! ${mark} en ${name}${more}. ${thanks} #NuevaMarca #CrossFit`
    : `¡Nuevo RM! ${mark} en ${name}${more}. ${thanks} #NuevoRM #CrossFit`;
}
