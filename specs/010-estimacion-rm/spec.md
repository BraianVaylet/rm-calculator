# Spec 010 — Estimación de RM

> **Estado:** lista para planificar (`DEC-5`, 2026-12-13). Decisiones en `docs/BITACORA.md` (`DEC-4`).

## Por qué

Muchos atletas nunca probaron un 1RM real de un ejercicio, o no quieren probarlo. Sí saben cuánto movieron a varias repeticiones ("hice 80 kg × 5"). Con eso se puede estimar el RM y empezar a usar la calculadora el mismo día.

## User stories

- **US1** — Como atleta sin RM en un ejercicio, quiero estimarlo con un peso y las repeticiones que hice, para tener una base con la que calcular.
- **US2** — Como atleta, quiero guardar esa estimación como mi RM sin tipearla de nuevo.
- **US3** — Como atleta que ya tiene RM, quiero que la estimación no me ocupe la pantalla, pero tenerla a un toque.

## Criterios de aceptación

- **EST-A1** — En el detalle de los ejercicios **comunes** (propios o del catálogo) hay una sección "Estimación de RM", debajo de la calculadora (o del aviso "Todavía no registraste tu RM…" de CAT-A8) y del botón o formulario de registro, y antes del historial _(enmienda 2026-12-16: el registro va primero)_. En gimnásticos no aparece. _(enmienda 2026-12-23, `DEC-8`, implementa `FE-54`)_ El título es «👀 Estimación de RM». Va debajo de «Mis Series». _(enmienda 2026-12-23, `DEC-10`)_ El emoji pasa a un ícono y debajo del título, visible también cerrada, dice "Una serie alcanza para estimar tu RM y tener un punto de partida."
- **EST-A2** — Campos "Peso levantado (kg)" (placeholder "Ej: 80", acepta coma o punto) y "Repeticiones" (placeholder "Ej: 5", entero).
- **EST-A3** — Con los dos campos válidos se muestra "RM estimado" y el resultado de `peso / (1,0278 − 0,0278 × repeticiones)` con hasta 2 decimales ("112,51 kg"). Si falta un dato o es inválido, el resultado muestra "—". Errores, bajo el campo al salir de él: peso "Ingresá un número mayor a 0" (> 0 y ≤ 1000); repeticiones "Ingresá un número entero entre 1 y 20".
- **EST-A4** _(enmienda 2026-12-16)_ — La sección arranca siempre **cerrada**, tenga o no RM vigente: se ve solo el encabezado "Estimación de RM" con un chevron, y tocarlo la abre o la cierra. Si estaba abierta, al registrar el primer RM se cierra. Abierta o cerrada no se recuerda entre visitas.
- **EST-A5** — El botón "Guardar como RM" (deshabilitado sin resultado) abre el formulario de registro de REG-A10 con RM = el estimado, fecha = hoy y comentario "Estimado con {peso} kg × {reps} reps", todo editable. Recién "Guardar" del formulario crea el registro; "Cancelar" no guarda nada. _(enmienda 2026-12-22, spec 018, implementa `FE-51`)_ El aviso de RM estimado de «Series» abre el mismo formulario (SER-A12).
- **EST-A6** — Valores de referencia: 100 kg × 1 = 100; 100 kg × 5 = 112,51; 60 kg × 10 = 80,02.
- **EST-A7** — Funciona sin conexión.

## Edge cases

- Más de 20 repeticiones → error: la fórmula pierde precisión y diverge cerca de 37.
- Peso con decimales (72,5) → se acepta.
- El resultado supera 1000 kg (p. ej. 990 kg × 10) → se muestra, pero "Guardar como RM" queda deshabilitado con el texto "El RM estimado supera los 1000 kg.".
- El ejercicio cambia a gimnástico con la sección abierta → la sección desaparece (EST-A1).
- Se borra la única marca de un ejercicio del catálogo (CAT-A10) → vuelve a no tener RM; la sección no se reabre sola.

## Fuera de alcance

- Otras fórmulas (Epley, Lombardi) o elegir la fórmula.
- Estimar desde una marca ya guardada del historial.
- Guardar las estimaciones como dato aparte. Las series de la spec 018 guardan peso y repeticiones, no el estimado.
