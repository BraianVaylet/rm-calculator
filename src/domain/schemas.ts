import { z } from 'zod';
import { ALIAS_PATTERN, ISO_DATE_PATTERN, isExistingIsoDate, LIMITS } from './limits';

// Esquemas de la capa cliente (UX y forma). La autoridad final son las
// Security Rules, que se testean contra los mismos LIMITS (Art. IV.3).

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
} as const;
const MSG = VALIDATION_MESSAGES;

/** Texto opcional: recorta, limita, y vacío / ausente se guarda como `null`. */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .nullish()
    .transform((value) => (value ? value : null));

export const aliasSchema = z
  .string()
  .trim()
  .min(LIMITS.alias.min, MSG.aliasLength)
  .max(LIMITS.alias.max, MSG.aliasLength)
  .regex(ALIAS_PATTERN, MSG.aliasPattern);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email(MSG.email));

export const passwordSchema = z
  .string()
  .min(LIMITS.password.min, MSG.passwordLength)
  .max(LIMITS.password.max, MSG.passwordLength);

// Zod 4 corre este refine aunque fallen las longitudes de otros campos: la
// pantalla muestra todos los errores juntos (001 tech §3).
export const registerSchema = z
  .object({ alias: aliasSchema, email: emailSchema, password: passwordSchema, confirm: z.string() })
  .refine((data) => data.password === data.confirm, {
    path: ['confirm'],
    message: MSG.passwordMismatch,
  });

/** En el login no se revelan reglas de longitud: solo se exige que haya contraseña. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, MSG.passwordRequired).max(LIMITS.password.max, MSG.passwordLength),
});

/** Recuperar contraseña: solo el email (001 tech §5). */
export const resetSchema = z.object({ email: emailSchema });

export const exerciseNameSchema = z
  .string()
  .trim()
  .min(LIMITS.exerciseName.min, MSG.nameRequired)
  .max(LIMITS.exerciseName.max, MSG.nameMax);

export const rmKgSchema = z
  .number(MSG.positive)
  .positive(MSG.positive)
  .max(LIMITS.rmKg.max, MSG.outOfRange);

export const repsSchema = z
  .number(MSG.positiveInt)
  .int(MSG.positiveInt)
  .min(LIMITS.reps.min, MSG.positiveInt)
  .max(LIMITS.reps.max, MSG.outOfRange);

/** Estimación de RM (010 tech §1): peso como rmKg, pero con un único texto (EST-A3). */
export const estimateInputSchema = z.strictObject({
  kg: z.number(MSG.positive).positive(MSG.positive).max(LIMITS.rmKg.max, MSG.positive),
  reps: z
    .number(MSG.estimateReps)
    .int(MSG.estimateReps)
    .min(LIMITS.estimateReps.min, MSG.estimateReps)
    .max(LIMITS.estimateReps.max, MSG.estimateReps),
});

export const isoDateSchema = z
  .string()
  .regex(ISO_DATE_PATTERN, { error: MSG.dateFormat, abort: true })
  .refine(isExistingIsoDate, MSG.dateMissing);

export const commentSchema = optionalText(LIMITS.comment.max, MSG.commentMax);
export const observacionSchema = optionalText(LIMITS.observacion.max, MSG.observacionMax);

export const entryInputSchema = z.strictObject({
  rmKg: rmKgSchema.nullish().transform((value) => value ?? null),
  reps: repsSchema.nullish().transform((value) => value ?? null),
  date: isoDateSchema,
  comment: commentSchema,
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
export const catalogUpdateSchema = catalogInputSchema.partial();

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;
export type ResetInput = z.input<typeof resetSchema>;
export type EntryInput = z.output<typeof entryInputSchema>;
export type ExerciseMeta = z.output<typeof exerciseMetaSchema>;
export type CreateExerciseInput = z.input<typeof createExerciseSchema>;
export type EntryInputData = z.input<typeof entryInputSchema>;
export type ExerciseMetaInput = z.input<typeof exerciseMetaSchema>;
export type CatalogInput = z.input<typeof catalogInputSchema>;
export type CatalogData = z.output<typeof catalogInputSchema>;
export type CatalogUpdateData = z.output<typeof catalogUpdateSchema>;
