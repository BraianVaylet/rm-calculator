import * as z from 'zod/mini';
import { normalizeAccessCode } from './access';
import {
  ACCESS_CODE_PATTERN,
  ALIAS_PATTERN,
  ISO_DATE_PATTERN,
  isExistingIsoDate,
  LIMITS,
} from './limits';

// Esquemas de la capa cliente (UX y forma). La autoridad final son las
// Security Rules, que se testean contra los mismos LIMITS (Art. IV.3).
// `zod/mini`: la misma validación sin el generador de JSON Schema ni los textos en
// inglés, que la app no usa y pesan en el bundle (REL-1).

export const VALIDATION_MESSAGES = {
  aliasLength: `Entre ${LIMITS.alias.min} y ${LIMITS.alias.max} caracteres`,
  aliasPattern: 'Solo letras, números, espacios, punto, guion y guion bajo',
  email: 'Ingresá un email válido',
  passwordLength: `Entre ${LIMITS.password.min} y ${LIMITS.password.max} caracteres`,
  passwordRequired: 'Ingresá tu contraseña',
  passwordMismatch: 'Las contraseñas no coinciden',
  nameRequired: 'Ingresá un nombre',
  nameMax: `Máximo ${LIMITS.exerciseName.max} caracteres`,
  positive: 'Ingresá un número mayor a 0',
  positiveInt: 'Ingresá un número entero mayor a 0',
  outOfRange: 'Valor fuera de rango',
  dateFormat: 'Formato de fecha inválido',
  dateMissing: 'Fecha inexistente',
  commentMax: `Máximo ${LIMITS.comment.max} caracteres`,
  observacionMax: `Máximo ${LIMITS.observacion.max} caracteres`,
  estimateReps: `Ingresá un número entero entre ${LIMITS.estimateReps.min} y ${LIMITS.estimateReps.max}`,
  accessCodeRequired: 'Ingresá el código',
  accessCode: `Entre ${LIMITS.accessCode.min} y ${LIMITS.accessCode.max} letras o números`,
  accessMessageMax: `Máximo ${LIMITS.accessMessage.max} caracteres`,
} as const;
const MSG = VALIDATION_MESSAGES;

/** Texto opcional: recorta, limita, y vacío / ausente se guarda como `null`. */
const optionalText = (max: number, message: string) =>
  z.pipe(
    z.nullish(z.string().check(z.trim(), z.maxLength(max, message))),
    z.transform((value) => (value ? value : null)),
  );

/** Ausente se guarda como `null`. */
const orNull = <T extends z.ZodMiniType>(schema: T) =>
  z.pipe(
    z.nullish(schema),
    z.transform((value) => value ?? null),
  );

export const aliasSchema = z
  .string()
  .check(
    z.trim(),
    z.minLength(LIMITS.alias.min, MSG.aliasLength),
    z.maxLength(LIMITS.alias.max, MSG.aliasLength),
    z.regex(ALIAS_PATTERN, MSG.aliasPattern),
  );

export const emailSchema = z.pipe(z.string().check(z.trim(), z.toLowerCase()), z.email(MSG.email));

export const passwordSchema = z
  .string()
  .check(
    z.minLength(LIMITS.password.min, MSG.passwordLength),
    z.maxLength(LIMITS.password.max, MSG.passwordLength),
  );

// Zod 4 corre este refine aunque fallen las longitudes de otros campos: la
// pantalla muestra todos los errores juntos (001 tech §3).
export const registerSchema = z
  .object({ alias: aliasSchema, email: emailSchema, password: passwordSchema, confirm: z.string() })
  .check(
    z.refine((data) => data.password === data.confirm, {
      path: ['confirm'],
      message: MSG.passwordMismatch,
    }),
  );

/** En el login no se revelan reglas de longitud: solo se exige que haya contraseña. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .check(
      z.minLength(1, MSG.passwordRequired),
      z.maxLength(LIMITS.password.max, MSG.passwordLength),
    ),
});

/** Recuperar contraseña: solo el email (001 tech §5). */
export const resetSchema = z.object({ email: emailSchema });

export const exerciseNameSchema = z
  .string()
  .check(
    z.trim(),
    z.minLength(LIMITS.exerciseName.min, MSG.nameRequired),
    z.maxLength(LIMITS.exerciseName.max, MSG.nameMax),
  );

export const rmKgSchema = z
  .number(MSG.positive)
  .check(z.positive(MSG.positive), z.maximum(LIMITS.rmKg.max, MSG.outOfRange));

export const repsSchema = z
  .number(MSG.positiveInt)
  .check(
    z.int(MSG.positiveInt),
    z.minimum(LIMITS.reps.min, MSG.positiveInt),
    z.maximum(LIMITS.reps.max, MSG.outOfRange),
  );

/** Estimación de RM (010 tech §1): peso como rmKg, pero con un único texto (EST-A3). */
export const estimateInputSchema = z.strictObject({
  kg: z
    .number(MSG.positive)
    .check(z.positive(MSG.positive), z.maximum(LIMITS.rmKg.max, MSG.positive)),
  reps: z
    .number(MSG.estimateReps)
    .check(
      z.int(MSG.estimateReps),
      z.minimum(LIMITS.estimateReps.min, MSG.estimateReps),
      z.maximum(LIMITS.estimateReps.max, MSG.estimateReps),
    ),
});

export const isoDateSchema = z
  .string()
  .check(
    z.regex(ISO_DATE_PATTERN, { error: MSG.dateFormat, abort: true }),
    z.refine(isExistingIsoDate, MSG.dateMissing),
  );

export const commentSchema = optionalText(LIMITS.comment.max, MSG.commentMax);
export const observacionSchema = optionalText(LIMITS.observacion.max, MSG.observacionMax);

export const entryInputSchema = z.strictObject({
  rmKg: orNull(rmKgSchema),
  reps: orNull(repsSchema),
  date: isoDateSchema,
  comment: commentSchema,
});

/** Una serie (018): los límites de un registro, pero con los dos valores obligatorios. */
export const serieInputSchema = z.strictObject({
  reps: repsSchema,
  kg: rmKgSchema,
  date: isoDateSchema,
});

export const exerciseMetaSchema = z.strictObject({
  gimnastico: z.boolean(),
  observacion: observacionSchema,
  dolor: z.boolean(),
});

/** Alta de ejercicio con su primer registro (003 tech §4). El modo lo aplica `buildEntry`. */
export const createExerciseSchema = z.strictObject({
  name: exerciseNameSchema,
  ...exerciseMetaSchema.shape,
  entry: entryInputSchema,
});

/** Ejercicio del catálogo del profe (009 tech §1): sin "Genera dolor" ni registro. */
export const catalogInputSchema = z.strictObject({
  name: exerciseNameSchema,
  gimnastico: z.boolean(),
  observacion: observacionSchema,
});

/** Modificación parcial del catálogo: valida solo los campos que trae. */
export const catalogUpdateSchema = z.partial(catalogInputSchema);

/** Código de acceso tal como se escribe a mano (ACC-A4): sin espacios y en mayúsculas. */
export const accessCodeSchema = z
  .string()
  .check(
    z.overwrite(normalizeAccessCode),
    z.minLength(1, { error: MSG.accessCodeRequired, abort: true }),
    z.minLength(LIMITS.accessCode.min, { error: MSG.accessCode, abort: true }),
    z.maxLength(LIMITS.accessCode.max, { error: MSG.accessCode, abort: true }),
    z.regex(ACCESS_CODE_PATTERN, MSG.accessCode),
  );

/** Lo que publica el profe (ACC-A11). */
export const accessInputSchema = z.strictObject({
  code: accessCodeSchema,
  message: optionalText(LIMITS.accessMessage.max, MSG.accessMessageMax),
});

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;
export type ResetInput = z.input<typeof resetSchema>;
export type EntryInput = z.output<typeof entryInputSchema>;
export type ExerciseMeta = z.output<typeof exerciseMetaSchema>;
export type CreateExerciseInput = z.input<typeof createExerciseSchema>;
export type EntryInputData = z.input<typeof entryInputSchema>;
export type SerieInput = z.input<typeof serieInputSchema>;
export type ExerciseMetaInput = z.input<typeof exerciseMetaSchema>;
export type CatalogInput = z.input<typeof catalogInputSchema>;
export type CatalogData = z.output<typeof catalogInputSchema>;
export type CatalogUpdateData = z.output<typeof catalogUpdateSchema>;
export type AccessInput = z.input<typeof accessInputSchema>;
