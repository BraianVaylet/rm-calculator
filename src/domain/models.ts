// Modelo conceptual de 000 tech §3, sin detalles de la plataforma de datos.

/** Fecha de calendario `YYYY-MM-DD`. */
export type IsoDate = string;

/** Copia desnormalizada del registro vigente, guardada en el ejercicio. */
export type Current = { rmKg: number | null; reps: number | null; date: IsoDate };

export type Exercise = {
  id: string;
  name: string;
  gimnastico: boolean;
  observacion: string | null;
  dolor: boolean;
  current: Current | null;
};

/** Lo que se guarda de un registro (spec 004). */
export type EntryData = {
  rmKg: number | null;
  reps: number | null;
  date: IsoDate;
  comment: string | null;
};

/** Registro leído: `createdAt` en ms; desempata el vigente entre registros de la misma fecha. */
export type RmEntry = EntryData & { id: string; createdAt: number };

export type ExerciseListItem = {
  id: string;
  name: string;
  gimnastico: boolean;
  observacion: string | null;
  dolor: boolean;
  currentRm: { rmKg: number; date: IsoDate } | null;
  currentReps: { reps: number; date: IsoDate } | null;
  /** `catalog`: lo define el profe; el atleta solo carga marcas (009). */
  source: ExerciseSource;
  /** Del catálogo, borrado por el profe, con marcas del atleta (CAT-A14). */
  orphaned: boolean;
  /** Alta en el catálogo, en ms (USO-A11). `null` en los propios o si todavía no se sabe. */
  addedAt: number | null;
};

export type ExerciseSource = 'own' | 'catalog';

/** Vínculo del atleta a un ejercicio del catálogo: mismo id, solo el vigente (009 tech §1). */
export type CatalogLink = { id: string; current: Current | null };

/** Ejercicio del catálogo del profe (009 tech §1). `deleted` = borrado lógico. */
export type CatalogItem = {
  id: string;
  name: string;
  gimnastico: boolean;
  observacion: string | null;
  deleted: boolean;
};

/** Con su fecha de alta en ms; `null` mientras el servidor no la confirma (USO-A11). */
export type DatedCatalogItem = CatalogItem & { createdAt: number | null };
