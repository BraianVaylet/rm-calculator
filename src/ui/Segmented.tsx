import { useId } from 'react';

type Option<T extends string> = { readonly value: T; readonly label: string };

type SegmentedProps<T extends string> = {
  /** Obligatorio aunque haya un título visible: nombra el radiogroup. */
  label: string;
  /** De 2 a 4 opciones; con más, un select. */
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  full?: boolean;
};

// Radios nativos: teclado (flechas) y lector de pantalla salen gratis.
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  full = false,
}: SegmentedProps<T>) {
  const name = useId();
  return (
    <div
      className={full ? 'bv-segmented bv-segmented--full' : 'bv-segmented'}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((option, i) => {
        const id = `${name}-${i}`;
        return [
          <input
            key={`${option.value}-input`}
            type="radio"
            id={id}
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />,
          <label key={`${option.value}-label`} htmlFor={id}>
            {option.label}
          </label>,
        ];
      })}
    </div>
  );
}
