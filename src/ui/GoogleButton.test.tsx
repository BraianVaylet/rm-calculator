import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthDivider, GoogleButton } from './GoogleButton';

describe('GoogleButton (IDN-A1)', () => {
  it('se llama «Continuar con Google» y la G es decorativa', () => {
    const { container } = render(<GoogleButton onClick={() => {}} />);
    const button = screen.getByRole('button', { name: 'Continuar con Google' });
    expect(button).toHaveAttribute('data-variant', 'secondary');
    expect(button).toHaveAttribute('data-size', 'lg');
    expect(container.querySelector('svg.bv-google-g')).toHaveAttribute('aria-hidden', 'true');
  });

  it('en carga muestra spinner, queda aria-disabled y no dispara', async () => {
    const onClick = vi.fn();
    const { container } = render(<GoogleButton loading onClick={onClick} />);
    const button = screen.getByRole('button', { name: /Continuar con Google/ });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(container.querySelector('svg.bv-google-g')).toBeNull();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('disabled lo deshabilita', () => {
    render(<GoogleButton disabled onClick={() => {}} />);
    expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeDisabled();
  });
});

describe('AuthDivider', () => {
  it('muestra «o con tu email» como texto legible (no un separator, cuyo texto no se lee)', () => {
    render(<AuthDivider />);
    expect(screen.getByText('o con tu email')).toHaveClass('bv-auth__divider');
    expect(screen.queryByRole('separator')).toBeNull();
  });
});
