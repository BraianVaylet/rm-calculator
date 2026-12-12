import { useSession } from '../app/session';

// Páginas provisorias de UI-3 para que el router y las guardas tengan destino.
// Cada una se reemplaza por la real en su tarea FE-*.

/** Home provisoria hasta FE-2: ya saluda con el alias de la sesión (IDN-A19). */
export function HomePlaceholder() {
  const { user } = useSession();
  return (
    <>
      <p className="body bv-greeting">Hola, {user?.alias}</p>
      <h1 className="title-xl">Tus ejercicios</h1>
      <p>Pantalla en construcción (FE-2).</p>
    </>
  );
}

export function AppPlaceholder({ title, task }: { title: string; task: string }) {
  return (
    <>
      <h1 className="title-xl">{title}</h1>
      <p>Pantalla en construcción ({task}).</p>
    </>
  );
}
