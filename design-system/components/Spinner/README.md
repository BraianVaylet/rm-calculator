# Spinner

Indicador de acción en curso de 20px que hereda el color del contexto con `currentColor`.

Va dentro del botón que disparó la acción, antes del texto, con el botón en `aria-disabled="true"`. A pantalla completa (`FullScreenSpinner`) sólo mientras se resuelve la sesión.

## Lo que provee el consumidor
- El tamaño por clase si hace falta otro; el color lo toma del padre (`on-accent` dentro de un primario, `ink-muted` en texto suelto).
- Un texto acompañante o un `aria-label` cuando va solo.

## Reglas
- El botón en carga mantiene su etiqueta («Guardando…»), no se queda sólo con el spinner.
- Nunca un spinner para la carga inicial de una lista: eso es `Skeleton`.
- No lo tiñas de acento: el acento señala la acción, no su espera.
