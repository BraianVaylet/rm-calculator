import { useEffect, useId, useRef, useState } from 'react';
import { useTheme } from '../app/theme';
import { ACCENTS, type AccentId } from '../domain/accent';
import { IconButton } from './IconButton';
import { Icon } from './Icons';

// APA-A4/A5 y spec 007 tech §4: panel anclado al botón de paleta con la grilla
// de pastillas del design system. Es un botón que despliega un grupo (no un
// role="menu" con navegación por flechas), por eso aria-expanded y no
// aria-haspopup. Cierra al elegir, con Escape o con mousedown afuera.
export function AccentPicker() {
  const { accent, setAccent } = useTheme();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    anchor.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();

    function onMouseDown(event: MouseEvent) {
      if (!anchor.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function choose(id: AccentId) {
    setAccent(id);
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div className="bv-accent-anchor" ref={anchor}>
      <IconButton
        ref={trigger}
        label="Cambiar color de la app"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="palette" />
      </IconButton>
      {open && (
        <div className="bv-accent-menu">
          <fieldset className="bv-accent-menu__group" id={panelId}>
            <legend className="bv-field__label bv-accent-menu__title">Color de la app</legend>
            <div className="bv-accents">
              {ACCENTS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="bv-swatch"
                  aria-label={option.label}
                  aria-pressed={option.id === accent}
                  style={{ background: `var(--accent-${option.id})` }}
                  onClick={() => choose(option.id)}
                />
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </div>
  );
}
