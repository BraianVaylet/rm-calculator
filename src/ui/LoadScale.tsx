import { type LoadLevel, loadLabel } from '../domain/load';

const LEVELS: readonly LoadLevel[] = [1, 2, 3, 4, 5];

/** La escala de cinco pasos: siempre con su nivel y palabra, nunca color solo. */
export function LoadScale({ level }: { level: LoadLevel }) {
  return (
    <div>
      <div
        className="bv-scale"
        role="img"
        aria-label={`Carga en nivel ${level} de 5: ${loadLabel(level).toLowerCase()}`}
      >
        {LEVELS.map((step) => (
          <span key={step} className="bv-scale__step" data-level={step} data-on={step <= level} />
        ))}
      </div>
      <div className="bv-scale__labels" aria-hidden="true">
        <span>{loadLabel(1)}</span>
        <span>{loadLabel(5)}</span>
      </div>
    </div>
  );
}
