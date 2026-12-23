// Datos de prueba para usar la app a mano contra los emuladores (nunca producción: las
// direcciones y el proyecto `demo-` están fijos). Las credenciales son de prueba y solo
// existen en el emulador de Auth.
//
// Uso, con `pnpm emulators` corriendo:
//   pnpm seed             deja las cuentas de prueba y el catálogo como están acá abajo
//   pnpm seed --limpiar   antes borra TODO lo que haya en los emuladores
//
// Sin `--limpiar` se puede repetir: rehace las cuentas de prueba y no toca las que hayas
// creado vos. Los emuladores no guardan nada al cerrarse: hay que correrlo en cada arranque.
import { DEFAULT_EXERCISES, slugify } from '../src/domain/exercises.ts';

const PROJECT = 'demo-rm-calculator';
const AUTH = 'http://127.0.0.1:9099';
const FIRESTORE = 'http://127.0.0.1:8080';
const DATABASE = `projects/${PROJECT}/databases/(default)/documents`;
// `Bearer owner` solo existe en los emuladores: salta las reglas.
const HEADERS = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

const TEST_PASSWORD = 'prueba-123';

// ───────────────────────── datos ─────────────────────────
// Las fechas son «hace N días» para que las marcas no envejezcan con el archivo.

/** `since`: hace cuántos días se creó. Lo del catálogo posterior a la cuenta lleva «Nuevo». */
const PEOPLE = [
  { uid: 'prueba-profe', email: 'profe@prueba.test', alias: 'Profe', since: 300, admin: true },
  { uid: 'prueba-ana', email: 'ana@prueba.test', alias: 'Ana Pérez', since: 200 },
  { uid: 'prueba-beto', email: 'beto@prueba.test', alias: 'Beto', since: 150 },
  { uid: 'prueba-carla', email: 'carla@prueba.test', alias: 'Carla', since: 0 },
];

const CATALOG = [
  // Con los mismos ids que la precarga de la app, que así no los duplica.
  ...DEFAULT_EXERCISES.map((name) => ({ name, since: 400 })),
  { name: 'Muscle-up', gimnastico: true, since: 400 },
  { name: 'Wall Walk', gimnastico: true, since: 2 },
  { name: 'Hang Clean', since: 400, deleted: true },
];
const CATALOG_NOTES = {
  'Back SQ': 'Rompé el paralelo en todas.\nCodos abajo de la barra y rodillas hacia afuera.',
  DL: 'Espalda neutra. Si se redondea, bajá la carga.',
};

const EXERCISES = [
  { uid: 'prueba-profe', name: 'Snatch', marks: [{ ago: 20, kg: 60 }] },
  {
    // Todas las secciones del detalle: notas de los dos, series, estimación e historial.
    uid: 'prueba-ana',
    name: 'Back SQ',
    marks: [
      { ago: 190, kg: 95 },
      { ago: 120, kg: 105, comment: 'Con cinturón' },
      { ago: 60, kg: 110, series: [{ ago: 45, reps: 5, kg: 90 }] },
      {
        ago: 18,
        kg: 117.5,
        comment: 'Quedó una más en el tanque',
        series: [
          { ago: 14, reps: 5, kg: 95 },
          { ago: 9, reps: 3, kg: 105 },
          // Estima más que el RM: aparece el aviso.
          { ago: 3, reps: 3, kg: 112.5 },
        ],
      },
    ],
  },
  // Marca de más de 90 días: figura como vieja en «Atletas» del profe.
  { uid: 'prueba-ana', name: 'DL', marks: [{ ago: 130, kg: 140 }] },
  {
    uid: 'prueba-ana',
    name: 'Muscle-up',
    marks: [
      { ago: 80, reps: 3 },
      { ago: 25, reps: 5 },
    ],
  },
  // Borrado del catálogo y con marcas: el atleta puede conservarlo.
  { uid: 'prueba-ana', name: 'Hang Clean', marks: [{ ago: 70, kg: 62.5 }] },
  {
    uid: 'prueba-ana',
    name: 'Zercher squat',
    own: { observacion: 'Usar la almohadilla. Me molesta el codo derecho.', dolor: true },
    marks: [
      { ago: 100, kg: 70 },
      { ago: 40, kg: 77.5 },
    ],
  },
  {
    uid: 'prueba-beto',
    name: 'Back SQ',
    marks: [
      { ago: 90, kg: 130 },
      { ago: 12, kg: 137.5 },
    ],
  },
  { uid: 'prueba-beto', name: 'Clean', marks: [{ ago: 30, kg: 85 }] },
];

// ───────────────────────── fechas y valores de Firestore ─────────────────────────

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

/** Fecha de calendario local, como la guarda la app: en UTC, de noche daría mañana. */
const isoDate = (days) => {
  const date = daysAgo(days);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

function toValue(value) {
  if (value == null) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  if (typeof value === 'object') return { mapValue: { fields: toFields(value) } };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'string') return { stringValue: value };
  return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
}

function toFields(data) {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, toValue(value)]));
}

// ───────────────────────── emuladores ─────────────────────────

async function call(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: HEADERS,
    ...(body && { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    throw new Error(`${method} ${url}: ${response.status} ${await response.text()}`);
  }
}

const put = (path, data) =>
  call('PATCH', `${FIRESTORE}/v1/${DATABASE}/${path}`, { fields: toFields(data) });

/** Con sus subcolecciones, que el borrado común de Firestore deja. */
const clear = (path = '') => call('DELETE', `${FIRESTORE}/emulator/v1/${DATABASE}${path}`);

async function assertRunning() {
  try {
    await Promise.all([fetch(AUTH), fetch(FIRESTORE)]);
  } catch {
    console.error('No responden los emuladores. Levantalos en otra terminal con: pnpm emulators');
    process.exit(1);
  }
}

// ───────────────────────── carga ─────────────────────────

async function seedPerson({ uid, email, alias, since, admin }) {
  const accounts = `${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts`;
  await call('POST', `${accounts}:batchDelete`, { localIds: [uid], force: true });
  await call('POST', accounts, { localId: uid, email, password: TEST_PASSWORD });
  await clear(`/users/${uid}`);
  await put(`users/${uid}`, { alias, createdAt: daysAgo(since), schemaVersion: 2 });
  if (admin) await put(`admins/${uid}`, {});
}

async function seedCatalogItem({ name, since, gimnastico = false, deleted = false }) {
  await put(`catalog/${slugify(name)}`, {
    name,
    gimnastico,
    observacion: CATALOG_NOTES[name] ?? null,
    deleted,
    createdAt: daysAgo(since),
    // De ahora: la app relee solo lo que cambió desde su última copia.
    updatedAt: new Date(),
  });
}

/** Las marcas van de la más vieja a la más nueva: la última es la vigente. */
async function seedExercise({ uid, name, own, marks }) {
  const path = `users/${uid}/exercises/${slugify(name)}`;
  const entries = marks.map(({ ago, kg = null, reps = null, comment = null, series }) => ({
    rmKg: kg,
    reps,
    date: isoDate(ago),
    comment,
    createdAt: daysAgo(ago),
    ...(series && {
      series: series.map((serie, i) => ({
        // Mismo formato que los ids de Firestore: 20 letras o números.
        id: `serie${ago}x${i}`.padEnd(20, '0'),
        reps: serie.reps,
        kg: serie.kg,
        date: isoDate(serie.ago),
      })),
    }),
  }));
  const { rmKg, reps, date, createdAt } = entries.at(-1);
  await put(path, {
    ...(own ? { source: 'own', name, gimnastico: false, ...own } : { source: 'catalog' }),
    current: { rmKg, reps, date },
    createdAt: entries[0].createdAt,
    updatedAt: createdAt,
  });
  await Promise.all(entries.map((entry, i) => put(`${path}/entries/marca${i + 1}`, entry)));
}

const args = process.argv.slice(2);
const unknown = args.filter((arg) => arg !== '--limpiar');
if (unknown.length > 0) {
  console.error(`No conozco ${unknown.join(' ')}. La única opción es --limpiar.`);
  process.exit(1);
}

await assertRunning();
if (args.includes('--limpiar')) {
  await clear();
  await call('DELETE', `${AUTH}/emulator/v1/projects/${PROJECT}/accounts`);
  console.log('Emuladores vacíos.');
}
await Promise.all(PEOPLE.map(seedPerson));
await Promise.all(CATALOG.map(seedCatalogItem));
await Promise.all(EXERCISES.map(seedExercise));

console.log('Datos de prueba cargados. Entrá en http://127.0.0.1:5173 con cualquiera de estas:');
for (const { email, admin } of PEOPLE) console.log(`  ${email}${admin ? '  (admin)' : ''}`);
console.log(`Contraseña de todas: ${TEST_PASSWORD}`);
