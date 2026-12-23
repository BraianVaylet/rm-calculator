import * as z from 'zod/mini';
import { buildEntry, type EntryFormValues, entryFormToInput } from './entries';
import { AppError, type FieldErrors, fromZodError } from './errors';
import type { EntryData } from './models';
import {
  type CatalogData,
  type CatalogInput,
  type CatalogUpdateData,
  type CreateExerciseInput,
  catalogInputSchema,
  catalogUpdateSchema,
  createExerciseSchema,
  type EntryInputData,
  type ExerciseMeta,
  type ExerciseMetaInput,
  entryInputSchema,
  exerciseMetaSchema,
  exerciseNameSchema,
  type SerieInput,
  serieInputSchema,
} from './schemas';
import type { Serie } from './series';

// Lo que entra a una escritura, ya validado y normalizado. Lo usan todas las
// implementaciones de ExercisesRepository: el fake y el adaptador validan igual.

function parse<T extends z.ZodMiniType>(schema: T, value: unknown): z.output<T> {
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

/** Alta de un ejercicio del catálogo (009, solo admin). */
export function prepareCatalogInput(input: CatalogInput): CatalogData {
  return parse(catalogInputSchema, input);
}

/** Modificación parcial de un ejercicio del catálogo: valida solo los campos que trae. */
export function prepareCatalogUpdate(input: Partial<CatalogInput>): CatalogUpdateData {
  return parse(catalogUpdateSchema, input);
}

/** Registro listo para guardar según el modo del ejercicio (spec 004). */
export function prepareEntry(gimnastico: boolean, input: EntryInputData): EntryData {
  return buildEntry(gimnastico, parse(entryInputSchema, input));
}

/** Serie lista para guardar (018): el id lo pone cada implementación. */
export function prepareSerie(input: SerieInput): Omit<Serie, 'id'> {
  return parse(serieInputSchema, input);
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
 * Formulario de alta → input de `create` (003 plan FE-3, decisión 2). El
 * primer registro se traduce con `entryFormToInput`: todos los errores salen
 * en una sola pasada.
 */
export function exerciseFormToInput(form: NewExerciseForm): CreateExerciseInput {
  return {
    name: form.name,
    gimnastico: form.gimnastico,
    observacion: form.observacion,
    dolor: form.dolor,
    entry: entryFormToInput(form.gimnastico, form.entry),
  };
}
