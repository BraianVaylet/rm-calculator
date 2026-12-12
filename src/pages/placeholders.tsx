import { BRAND } from '../domain/brand';
import { AuthLayout } from '../ui/AuthLayout';

// Páginas provisorias de UI-3 para que el router y las guardas tengan destino.
// Cada una se reemplaza por la real en su tarea FE-*.

export function LoginPlaceholder() {
  return (
    <AuthLayout title="Iniciá sesión" subtitle={BRAND.tagline}>
      <p>Pantalla en construcción (FE-1).</p>
    </AuthLayout>
  );
}

export function RegisterPlaceholder() {
  return (
    <AuthLayout title="Creá tu cuenta">
      <p>Pantalla en construcción (FE-1).</p>
    </AuthLayout>
  );
}

export function RecoverPlaceholder() {
  return (
    <AuthLayout title="Recuperá tu contraseña">
      <p>Pantalla en construcción (FE-1).</p>
    </AuthLayout>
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
