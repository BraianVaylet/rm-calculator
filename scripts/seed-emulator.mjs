// Datos de prueba para verificar a mano contra los emuladores (nunca producción):
// el profe con marcas propias y dos atletas activos más uno sin marcas. Las
// credenciales son de prueba y solo existen en el emulador de Auth.
// Uso: con `pnpm emulators` corriendo, `node scripts/seed-emulator.mjs`.

const PROJECT = 'demo-rm-calculator';
const AUTH = 'http://127.0.0.1:9099';
const FIRESTORE = 'http://127.0.0.1:8080';
const DOCS = `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents`;
const OWNER = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

export const TEST_PASSWORD = 'prueba-123';
const PEOPLE = [
  { key: 'profe', email: 'profe@rmdq.test', alias: 'Profe' },
  { key: 'ana', email: 'ana@rmdq.test', alias: 'Ana Pérez' },
  { key: 'beto', email: 'beto@rmdq.test', alias: 'Beto' },
  { key: 'carla', email: 'carla@rmdq.test', alias: 'Carla' },
];

const now = () => ({ timestampValue: new Date().toISOString() });
const str = (v) => (v == null ? { nullValue: null } : { stringValue: v });
const num = (v) =>
  v == null
    ? { nullValue: null }
    : Number.isInteger(v)
      ? { integerValue: String(v) }
      : { doubleValue: v };

async function put(path, fields) {
  const res = await fetch(`${DOCS}/${path}`, {
    method: 'PATCH',
    headers: OWNER,
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
}

async function signUp(email) {
  const res = await fetch(
    `${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: TEST_PASSWORD, returnSecureToken: true }),
    },
  );
  const body = await res.json();
  if (!res.ok) throw new Error(`${email}: ${JSON.stringify(body)}`);
  return body.localId;
}

async function exercise(uid, id, { name, gimnastico = false, catalog = false }, marks) {
  const value = ([date, v]) => ({
    rmKg: gimnastico ? null : v,
    reps: gimnastico ? v : null,
    date,
  });
  const last = value(marks.at(-1));
  const current = {
    mapValue: {
      fields: { rmKg: num(last.rmKg), reps: num(last.reps), date: str(last.date) },
    },
  };
  await put(
    `users/${uid}/exercises/${id}`,
    catalog
      ? { source: str('catalog'), current, createdAt: now(), updatedAt: now() }
      : {
          source: str('own'),
          name: str(name),
          gimnastico: { booleanValue: gimnastico },
          observacion: str(null),
          dolor: { booleanValue: false },
          current,
          createdAt: now(),
          updatedAt: now(),
        },
  );
  let i = 0;
  for (const mark of marks) {
    const v = value(mark);
    i += 1;
    await put(`users/${uid}/exercises/${id}/entries/e${i}`, {
      rmKg: num(v.rmKg),
      reps: num(v.reps),
      date: str(v.date),
      comment: str(null),
      createdAt: { timestampValue: new Date(Date.now() + i).toISOString() },
    });
  }
}

const uids = {};
for (const person of PEOPLE) {
  uids[person.key] = await signUp(person.email);
  await put(`users/${uids[person.key]}`, {
    alias: str(person.alias),
    createdAt: now(),
    schemaVersion: { integerValue: '2' },
  });
}
await put(`admins/${uids.profe}`, {});
await put('catalog/back-squat', {
  name: str('Back squat'),
  gimnastico: { booleanValue: false },
  observacion: str('Bajar paralelo'),
  deleted: { booleanValue: false },
  createdAt: now(),
  updatedAt: now(),
});

await exercise(uids.profe, 'snatch-propio', { name: 'Snatch propio' }, [['2026-12-01', 60]]);
await exercise(uids.ana, 'back-squat', { name: 'Back squat', catalog: true }, [
  ['2026-03-01', 100],
  ['2026-08-10', 110],
  ['2026-12-05', 117.5],
]);
await exercise(uids.ana, 'zercher', { name: 'Zercher squat' }, [
  ['2026-01-10', 80],
  ['2026-11-01', 90],
]);
await exercise(uids.ana, 'muscle-up', { name: 'Muscle-up', gimnastico: true }, [['2026-11-20', 5]]);
await exercise(uids.beto, 'clean', { name: 'Clean' }, [
  ['2026-06-01', 70],
  ['2026-12-01', 75],
]);

console.log(
  `Listo. Cuentas: ${PEOPLE.map((p) => p.email).join(', ')} (contraseña en este archivo).`,
);
