import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';

const BACK = { to: '/', label: 'Volver a Ejercicios' };

describe('PageHeader (USO-A14)', () => {
  it('USO-A14: «‹» dice a dónde va, el título es el h1 y las acciones van a la derecha', () => {
    render(
      <MemoryRouter>
        <PageHeader
          title="Back squat"
          back={BACK}
          actions={<button type="button">Editar</button>}
        />
      </MemoryRouter>,
    );
    const header = screen.getByRole('banner');
    const back = within(header).getByRole('link', { name: 'Volver a Ejercicios' });
    expect(back).toHaveAttribute('href', '/');
    expect(back).toHaveClass('bv-icon-button');
    const title = within(header).getByRole('heading', { level: 1, name: 'Back squat' });
    expect(title).toHaveClass('bv-header__title');
    expect(back.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const action = within(header).getByRole('button', { name: 'Editar' });
    expect(title.compareDocumentPosition(action)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('sin título todavía muestra un esqueleto y ningún h1', () => {
    render(
      <MemoryRouter>
        <PageHeader title={null} back={BACK} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('heading')).toBeNull();
    expect(document.querySelector('.bv-skeleton')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Volver a Ejercicios' })).toBeVisible();
  });
});
