import { type ComponentProps, type ReactNode, useId } from 'react';

/** Props que Field le pasa al control: id, clase base y estado accesible. */
export type FieldControlProps = {
  id: string;
  className: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
};

type FieldProps = {
  label: string;
  /** Mensaje de validación del campo. Si hay error, la ayuda no se muestra. */
  error?: string | null | undefined;
  hint?: string | undefined;
  /** Unidad visible dentro del control (`kg`, `%`). */
  suffix?: string;
  /** El control (input, textarea o select) recibe las props y las esparce. */
  children: (control: FieldControlProps) => ReactNode;
};

// design-system/components/Field. Render-prop en vez de cloneElement: el
// consumidor ve qué props recibe el control y puede sumar las suyas.
export function Field({ label, error, hint, suffix, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error || hint;

  const control: FieldControlProps = { id, className: 'bv-field__input' };
  if (error) control['aria-invalid'] = true;
  if (message) control['aria-describedby'] = messageId;

  return (
    <div className="bv-field">
      <label className="bv-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="bv-field__control">
        {children(control)}
        {suffix && (
          <span className="bv-field__affix" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {error ? (
        <p className="bv-field__error" id={messageId}>
          {error}
        </p>
      ) : (
        hint && (
          <p className="bv-field__help" id={messageId}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

type CheckProps = Omit<ComponentProps<'input'>, 'type' | 'title'> & {
  title: string;
  hint?: string;
  /** Decisión con explicación: fila con borde. */
  boxed?: boolean;
  /** `danger` para «Genera dolor». */
  tone?: 'danger';
};

export function Check({ title, hint, boxed = false, tone, ...input }: CheckProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const hintId = `${id}-hint`;
  return (
    <label className={boxed ? 'bv-check bv-check--boxed' : 'bv-check'} data-tone={tone}>
      <input
        {...input}
        type="checkbox"
        aria-labelledby={titleId}
        aria-describedby={hint ? hintId : undefined}
      />
      <span className="bv-check__box" />
      <span>
        <span className="bv-check__title" id={titleId}>
          {title}
        </span>
        {hint && (
          <span className="bv-check__hint" id={hintId}>
            {hint}
          </span>
        )}
      </span>
    </label>
  );
}
