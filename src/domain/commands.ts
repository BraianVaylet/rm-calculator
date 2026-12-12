import { z } from 'zod';
import { buildEntry, type EntryFormValues } from './entries';
import { AppError, type FieldErrors, fromZodError } from './errors';
import type { EntryData } from './models';
import {
  type CreateExerciseInput,
  createExerciseSchema,
  type EntryInputData,
  type ExerciseMeta,
  type ExerciseMetaInput,
  entryInputSchema,
  exerciseMetaSchema,
  exerciseNameSchema,
} from './schemas';

// Lo que entra a una escritura, ya validado y normalizado. Lo usan todas las
// implementaciones de ExercisesRepository: el fake y el adaptador validan igual.

function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw fromZodError(result.error);
  return result.data;
}

const nameOnly = z.strictObject({ name: exerciseNameSchema });

export function prepareName(name: string): string {
  return parse(nameOnly, { name }).name;
}

export function prepareMeta(meta: ExerciseMetaInput): ExerciseMeta {
  return parse(exerciseMetaSchema, meta);
}

/** Registro listo para guardar según el modo del ejercicio (spec 004). */
export function prepareEntry(gimnastico: boolean, input: EntryInputData): EntryData {
  return buildEntry(gimnastico, parse(entryInputSchema, input));
}

function prefixed(fields: FieldErrors | undefined, prefix: string): FieldErrors {
  return Object.fromEntries(Object.entries(fields ?? {}).map(([k, v]) => [`${prefix}${k}`, v]));
}

/** Alta de ejercicio: los errores del primer registro llevan el prefijo `entry.`. */
export function prepareCreate(input: CreateExerciseInput): {
  exercise: { name: string } & ExerciseMeta;
  entry: EntryData;
} {
  const { entry, ...exercise } = parse(createExerciseSchema, input);
  try {
    return { exercise, entry: buildEntry(exercise.gimnastico, entry) };
  } catch (error) {
    if (error instanceof AppError && error.code === 'VALIDATION') {
      throw new AppError('VALIDATION', prefixed(error.fields, 'entry.'));
    }
    throw error;
  }
}

/** Texto del formulario de alta (FE-3). */
export type NewExerciseForm = {
  name: string;
  gimnastico: boolean;
  observacion: string;
  dolor: boolean;
  entry: EntryFormValues;
};

/**
 * Texto numérico → número. Vacío → `null` (opcional); ilegible → `NaN`, que el
 * esquema rechaza con el mensaje del campo. Acepta coma decimal.
 */
function numberOrNaN(text: string): number | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : Number(trimmed.replace(',', '.'));
}

/**
 * Formulario de alta → input de `create` (003 plan FE-3, decisión 2). El modo
 * descarta el valor del otro campo, y en modo común el RM vacío viaja como
 * `NaN`: así el esquema informa todos los errores en una sola pasada, en vez
 * de esperar a `buildEntry`, que solo corre si el resto ya es válido.
 */
export function exerciseFormToInput(form: NewExerciseForm): CreateExerciseInput {
  const { entry } = form;
  const value = numberOrNaN(form.gimnastico ? entry.reps : entry.rm);
  return {
    name: form.name,
    gimnastico: form.gimnastico,
    observacion: form.observacion,
    dolor: form.dolor,
    entry: {
      rmKg: form.gimnastico ? null : (value ?? Number.NaN),
      reps: form.gimnastico ? value : null,
      date: entry.date,
      comment: entry.comment,
    },
  };
}
