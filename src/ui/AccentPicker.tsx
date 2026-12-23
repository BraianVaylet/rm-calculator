import { useTheme } from '../app/theme';
import { ACCENTS } from '../domain/accent';

// APA-A4 (enmienda USO-A13): las cinco muestras del design system, a la vista en la
// card «Apariencia». Elegir se aplica en el momento; no hay menú que abrir ni cerrar.
export function AccentPicker() {
  const { accent, setAccent } = useTheme();
  return (
    <fieldset className="bv-accent-group">
      <legend className="bv-field__label bv-accent-group__title">Color de la app</legend>
      <div className="bv-accents">
        {ACCENTS.map((option) => (
          <button
            key={option.id}
            type="button"
            className="bv-swatch"
            aria-label={option.label}
            aria-pressed={option.id === accent}
            style={{ background: `var(--accent-${option.id})` }}
            onClick={() => setAccent(option.id)}
          />
        ))}
      </div>
    </fieldset>
  );
}
