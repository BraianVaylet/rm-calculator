import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Alert } from './Alert';
import { BackLink } from './BackLink';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { Skeleton } from './Skeleton';

describe('Card', () => {
  it('agrupa con título opcional como encabezado', () => {
    render(<Card title="RM base">contenido</Card>);
    const heading = screen.getByRole('heading', { level: 2, name: 'RM base' });
    expect(heading).toHaveClass('bv-card__title');
    expect(heading.closest('section')).toHaveClass('bv-card');
  });

  it('variante danger y nivel de encabezado configurable', () => {
    render(
      <Card title="Zona de peligro" titleLevel={3} danger>
        x
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 3 }).closest('section')).toHaveClass(
      'bv-card',
      'bv-card--danger',
    );
  });
});

describe('Alert', () => {
  it('es de error por defecto, con el ícono alert y sin rol vivo', () => {
    const { container } = render(<Alert>Algo salió mal</Alert>);
    const alert = container.querySelector('.bv-alert');
    expect(alert).not.toHaveAttribute('data-tone');
    expect(alert?.querySelector('svg')).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('anuncia cuando responde a una acción', () => {
    render(<Alert announce>Credenciales incorrectas</Alert>);
    expect(screen.getByRole('alert')).toHaveTextContent('Credenciales incorrectas');
  });

  it('tono ok para confirmar un flujo', () => {
    const { container } = render(<Alert tone="ok">Listo</Alert>);
    expect(container.querySelector('.bv-alert')).toHaveAttribute('data-tone', 'ok');
  });
});

describe('Badge', () => {
  it('dice su estado con texto y tono', () => {
    render(<Badge tone="accent">Vigente</Badge>);
    const badge = screen.getByText('Vigente');
    expect(badge).toHaveClass('bv-badge');
    expect(badge).toHaveAttribute('data-tone', 'accent');
  });

  it('neutro sin tono', () => {
    render(<Badge>Histórico</Badge>);
    expect(screen.getByText('Histórico')).not.toHaveAttribute('data-tone');
  });
});

describe('Skeleton', () => {
  it('es invisible para lectores de pantalla y toma su alto', () => {
    const { container } = render(<Skeleton height={76} />);
    const sk = container.querySelector('.bv-skeleton');
    expect(sk).toHaveAttribute('aria-hidden', 'true');
    expect(sk).toHaveStyle({ height: '76px' });
  });

  it('el radio sale de los tokens según lo que reemplaza', () => {
    const { container } = render(<Skeleton height={200} radius="pill" />);
    expect(container.querySelector('.bv-skeleton')?.getAttribute('style')).toContain(
      'border-radius: var(--radius-pill)',
    );
  });
});

describe('EmptyState', () => {
  it('muestra título, texto y siempre una acción', () => {
    render(
      <EmptyState
        icon="barbell"
        title="Todavía no hay ejercicios"
        text="Agregá el primero para empezar."
        action={<Button variant="primary">Nuevo ejercicio</Button>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Todavía no hay ejercicios' })).toHaveClass(
      'bv-empty__title',
    );
    expect(screen.getByText('Agregá el primero para empezar.')).toHaveClass('bv-empty__text');
    expect(screen.getByRole('button', { name: 'Nuevo ejercicio' })).toBeInTheDocument();
  });
});

describe('BackLink', () => {
  it('es un link al destino, con su nombre y sin la palabra «Volver»', () => {
    const router = createMemoryRouter(
      [{ path: '/exercises/1', element: <BackLink to="/exercises">Ejercicios</BackLink> }],
      { initialEntries: ['/exercises/1'] },
    );
    render(<RouterProvider router={router} />);
    const link = screen.getByRole('link', { name: 'Ejercicios' });
    expect(link).toHaveClass('bv-back');
    expect(link).toHaveAttribute('href', '/exercises');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
