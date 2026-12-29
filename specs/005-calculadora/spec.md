# Spec 005 — Calculadora de cargas por porcentaje

> **Estado:** lista para planificar. Es el corazón del producto. **Enmienda v2** (`DEC-5`, 2026-12-13): redondeo Exacto / Aproximado (CAL-A5, A9), chip activo como el registro elegido del historial y sin marca de nivel (CAL-A3), disco de 200 px (`design-system/`, `UI-7`).

## Por qué

En el box el coach dice "3×5 al 80 %" y el atleta necesita saber **ya** cuánto cargar en la barra, redondeado a los discos que tiene. Hacer la cuenta mental entre series es lento y propenso a errores.

## User stories

- **US1** — Como atleta, quiero tocar un porcentaje y ver el peso a cargar al instante.
- **US2** — Como atleta, quiero un porcentaje libre (ej. 72,5 %).
- **US3** — Como atleta, quiero elegir entre el peso exacto y uno aproximado fácil de armar con discos, y que la app recuerde mi preferencia.
- ~~**US4** — Como atleta, quiero calcular sobre una marca vieja del historial para comparar.~~ _(retirada 2026-12-22, spec 018)_
- **US5** — Como atleta, quiero una señal visual de qué tan pesada es la carga.

## Criterios de aceptación

- **CAL-A1** — La calculadora aparece en el detalle de ejercicios **comunes**; en gimnásticos no se muestra.
- **CAL-A2** — Card de base: etiqueta "RM base" (o "Máximo de reps" en gimnásticos), badge "Vigente" si la base es el registro vigente o "Histórico" si no, valor grande ("72,5 kg"), fecha y comentario en cursiva si hay. En gimnásticos muestra las reps de la base ("— reps" si no hay). _(enmienda 2026-12-22, spec 015)_ Si la vigente es menor que la mejor, suma «Mejor marca» (USO-A8). _(enmienda 2026-12-22, spec 018, implementa `FE-50`)_ La base es siempre la vigente: «Histórico» se retira. _(enmienda 2026-12-23, `DEC-8`, implementa `FE-54`)_ El comentario ya no va acá: pasa a «Mis notas» (EJE-A19).
- **CAL-A3** — Chips de porcentaje **65 / 75 / 80 / 85 / 90 / 95 %** en grilla de 3 columnas; cada chip muestra el % y debajo el peso ya redondeado, que es la cifra más grande _(enmienda 2026-12-22, spec 015: USO-A5)_. Van arriba del dial (USO-A4). El chip activo queda resaltado como el registro elegido del historial (borde de acento y fondo de acento suave); los chips no llevan marca de color de nivel _(enmienda v2, `UI-6`)_. Por defecto está activo **80 %**. _(enmienda 2026-12-23, `DEC-8`, implementa `FE-54`)_ Van debajo del dial (USO-A4).
- **CAL-A4** — Campo "Porcentaje personalizado" (sufijo "%", placeholder "Ej: 72,5", acepta coma o punto). Con un valor válido (> 0 y ≤ 200) reemplaza al chip activo (ningún chip queda resaltado); vacío vuelve al chip. Fuera de rango: error "Ingresá un porcentaje entre 1 y 200" y el resultado muestra "—". Tocar un chip vacía el campo personalizado.
- **CAL-A5** _(enmienda v2, implementa `DOM-9` y `UI-5`)_ — Control de redondeo con dos opciones, **Exacto** (el valor tal cual se calcula) y **Aproximado** (al 0,5 kg más cercano); por defecto **Aproximado**. Va en la misma fila que el porcentaje personalizado si entra a 320 px; si no, debajo. La elección se recuerda en el dispositivo (todas las pantallas, entre visitas); una preferencia de la versión anterior (1,25 / 2,5 / 5) pasa a Aproximado.
- **CAL-A6** — Resultado en un "disco" central: arriba "{pct}% de {RM} kg", el peso redondeado en grande, "kg" debajo y, si el redondeo difiere del exacto en más de 0,004 kg, "exacto: {valor} kg".
- **CAL-A7** _(enmienda v2)_ — Alrededor del disco, un anillo de progreso que se llena según el porcentaje (100 % = lleno; más de 100 % se ve lleno) y toma el color del **nivel de carga** de `design-system/03-carga.md`: 1 Liviana (≤ 60 %), 2 Moderada (61–75 %), 3 Media (76–85 %), 4 Pesada (86–94 %), 5 Máxima (≥ 95 %). Debajo, un chip con el número de nivel y su palabra (el color nunca va solo). Transición de 500 ms, apagada con movimiento reducido.
- **CAL-A8** — La base es por defecto el registro vigente; tocar un registro del historial cambia la base (spec 004) y todos los valores se recalculan al instante. _(enmienda 2026-12-22, spec 018, implementa `FE-50`)_ **La base es siempre el registro vigente** (SER-A9); al cambiar el vigente, los valores se recalculan al instante.
- **CAL-A9** _(enmienda v2, implementa `DOM-9`)_ — Resultados de referencia: 85 % de 100 kg = 85; en Aproximado, 80 % de 24 = 19 (exacto 19,2), 50 % de 43 = 21,5, 75 % de 21 = 16 (exacto 15,75) y 80 % de 72,5 = 58; el valor binario 56,25000000000001 se muestra 56,25 en Exacto.
- **CAL-A10** — Todo el cálculo funciona sin conexión.
- **CAL-A11** _(2026-12-29, implementa `FE-66`)_ — Con más de una marca, la card de base muestra a la derecha «Evolución» y el % desde la primera marca hasta la vigente: el mismo cálculo y formato que «Todo» en Estadísticas (STA-A3, A4), en reps si es gimnástico. Con una sola marca con valor en el modo actual, o si la vigente no tiene valor («—»), no se muestra nada.

## Edge cases

- Porcentaje personalizado 0, negativo, > 200 o no numérico → error y "—".
- Porcentaje > 100 (ej. 105 % para cargas de prueba) → se calcula; anillo lleno, carga pesada.
- RM con decimales (72,25) y redondeo exacto → muestra hasta 2 decimales.
- Aproximado con resultado a mitad de camino (ej. 19,25) → al 0,5 más cercano, hacia arriba en el empate (19,5).
- Se borra el vigente → la base pasa a ser el siguiente registro _(enmienda 2026-12-22, spec 018)_.

## Fuera de alcance

- Calculadora de discos (qué discos poner de cada lado) y peso de la barra.
- Libras.
- Porcentajes preferidos configurables.
- Tablas de series/repeticiones.
