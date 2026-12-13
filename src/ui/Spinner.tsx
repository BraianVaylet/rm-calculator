type SpinnerProps = {
  /** Solo cuando va suelto, sin texto al lado: lo anuncia como estado. */
  label?: string;
  className?: string;
};

// Hereda el color del contexto (currentColor): on-accent en un primario,
// ink-muted suelto. Nunca de acento.
export function Spinner({ label, className }: SpinnerProps) {
  return (
    <svg
      className={className ? `bv-spinner ${className}` : 'bv-spinner'}
      viewBox="0 0 20 20"
      focusable="false"
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <circle cx="10" cy="10" r="7" />
    </svg>
  );
}

/** Solo mientras se resuelve la sesión (FUN-A3). Para listas, Skeleton. */
export function FullScreenSpinner() {
  return (
    <div className="bv-fullscreen">
      <Spinner label="Cargando" />
    </div>
  );
}
