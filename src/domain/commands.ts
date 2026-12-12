import { z } from 'zod';
import { buildEntry } from './entries';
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
