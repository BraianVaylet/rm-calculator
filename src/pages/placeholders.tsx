// Páginas provisorias de UI-3 para que el router y las guardas tengan destino.
// Cada una se reemplaza por la real en su tarea FE-*.

export function AppPlaceholder({ title, task }: { title: string; task: string }) {
  return (
    <>
      <h1 className="title-xl">{title}</h1>
      <p>Pantalla en construcción ({task}).</p>
    </>
  );
}
