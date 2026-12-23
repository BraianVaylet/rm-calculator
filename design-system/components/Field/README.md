# Field

Campo de formulario completo: label, control, y error o ayuda — con input, textarea, select y checkbox sobre el mismo esqueleto.

## Lo que provee el consumidor
- `label` (texto) y el control; el `id` del control y el `for` del label los genera el componente (`useId`).
- `error` (string) → pinta `aria-invalid="true"` en el control y muestra `.bv-field__error`; sin error, `hint` va en `.bv-field__help`. Nunca los dos a la vez.
- `suffix` (`kg`, `%`) → `.bv-field__affix`, con `pointer-events: none`.
- Checkbox: `.bv-check` (fila), `.bv-check--boxed` cuando es una decisión con explicación, `data-tone="danger"` para «Genera dolor».

## Reglas
- Borde `line-control`, no `line`: un control es una marca con significado y necesita 3:1.
- El foco es el anillo monocromo `focus` más `border-color: ink`; nunca un halo de acento.
- Los campos numéricos (RM, %, reps) van con cifras de ancho fijo (`tabular-nums`): al tipear, la cifra no se mueve.
- Alto fijo `size-control-md` (44px) para todos los controles de una línea, incluido el `input[type=date]` de iOS.
- El error va **debajo** del campo, nunca como placeholder ni como título del formulario; para el error del submit usá `Alert`.
