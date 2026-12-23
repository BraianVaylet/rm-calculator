# Spec 004 — Registros: historial de marcas y marca vigente

> **Estado:** lista para planificar.

## Por qué

Cada ejercicio guarda **todas** sus marcas (RM en kg o máximo de repeticiones) con fecha y comentario, para ver la evolución. La marca vigente es siempre la más reciente, y es la única que usa la calculadora _(enmienda 2026-12-22, spec 018)_.

## User stories

- **US1** — Como atleta, quiero registrar un nuevo RM (o marca de reps) cuando lo supero.
- **US2** — Como atleta, quiero ver el historial completo de un ejercicio.
- **US3** — Como atleta, quiero corregir o borrar un registro cargado mal.
- **US4** — Como atleta, quiero anotar un comentario en cada registro ("con cinturón", "sin dolor de hombro").

## Criterios de aceptación

### Formulario de registro (común a alta de ejercicio, detalle y edición)

- **REG-A1** — Modo común: "RM (kg)" obligatorio (decimal, acepta coma o punto, placeholder "Ej: 100"). Modo gimnástico: "Máximo de repeticiones (opcional)" (entero, placeholder "Ej: 12").
- **REG-A2** — "Fecha" obligatoria, por defecto hoy (fecha local).
- **REG-A3** — "Comentario (opcional)", máx. 300, placeholder "Ej: con cinturón, sin dolor de hombro…". Vacío se guarda como sin comentario.
- **REG-A4** — Validaciones: RM > 0 y ≤ 1000 ("Ingresá un número mayor a 0" / "Valor fuera de rango"); reps entero > 0 y ≤ 1000 ("Ingresá un número entero mayor a 0"); fecha existente con formato válido ("Formato de fecha inválido" / "Fecha inexistente").
- **REG-A5** — En modo gimnástico el peso se descarta; en modo común las reps se descartan.

### Marca vigente

- **REG-A6** — La vigente es el registro de fecha más reciente; a igual fecha, el último cargado.
- **REG-A7** — Agregar un registro con fecha más vieja que la vigente no cambia la vigente. Editar o borrar la vigente recalcula la vigente con el siguiente registro.
- **REG-A8** — La Home refleja siempre la vigente de cada ejercicio (spec 003).

### En el detalle

- **REG-A9** — Sección "Historial" con la ayuda "Tocá uno para usarlo de base". Cada registro: fecha (dd/mm/aaaa), badge "Vigente" en el primero, comentario truncado si hay, y el valor ("72,5 kg" / "12 reps" / "— reps"). Tocar uno lo elige como base de la calculadora (spec 005) y queda resaltado. _(enmienda 2026-12-22, spec 015)_ Muestra la diferencia con el anterior (USO-A9). _(enmienda 2026-12-22, spec 018, implementa `FE-50`)_ Ya no elige la base ni lleva esa ayuda: tocar un RM con series las despliega (SER-A8, A9). _(enmienda 2026-12-23, `DEC-8`, implementa `FE-54`)_ Es una card plegable como «Mis Series» y «Estimación de RM»: arranca siempre cerrada, con el gráfico (GRA-A1) y la lista adentro, y no se recuerda entre visitas. _(enmienda 2026-12-23, `DEC-9`)_ El título es "📈 Historial". Más tarde ese día, `DEC-10`: el emoji pasa a un ícono, el título queda "Historial" y debajo, visible también cerrado, dice "Seguí la evolución de tus marcas: cada suba y cada baja cuentan."
- **REG-A10** — Botón "Registrar nuevo RM" ("Registrar nueva marca" en gimnásticos) que despliega el formulario con "Cancelar" / "Guardar". Al guardar, el registro nuevo pasa a ser la base elegida y el formulario se cierra y resetea. _(enmienda 2026-12-22, spec 015)_ El botón queda fijo abajo (USO-A6) y guardar confirma con un aviso (USO-A7). Sin marcas, el formulario arranca abierto (USO-A12). _(enmienda 2026-12-22, spec 018, implementa `FE-50`)_ La base es siempre el vigente: uno con fecha más vieja se guarda sin cambiarla (REG-A7).

### En la edición

- **REG-A11** — Sección "Historial de RMs" ("Historial de marcas" en gimnásticos). Cada registro con valor, fecha, comentario y acciones "Editar registro del {fecha}" (lápiz) y "Borrar registro del {fecha}" (tacho).
- **REG-A12** — Editar abre el formulario en el lugar con los valores cargados; "Cancelar" / "Guardar".
- **REG-A13** — Borrar pide confirmación: "¿Borrar este registro?" / "Se borra el registro de {valor} del {fecha}." / "Borrar". _(enmienda 2026-12-22, spec 018, implementa `FE-50`)_ Si tiene series, también lo dice (SER-A10).
- **REG-A14** — **No se puede borrar el único registro** de un ejercicio. Con un solo registro, el encabezado dice "El único registro no se puede borrar", el tacho se ve atenuado y tocarlo muestra "Es el único registro del ejercicio. Si querés sacarlo, eliminá el ejercicio completo." (no hace nada más).
- **REG-A15** — Botón "Agregar RM" ("Agregar marca" en gimnásticos) con el mismo formulario.

### Validación profunda

- **REG-A16** — Se rechazan, aunque se salteen las pantallas: RM ≤ 0 o > 1000; reps no enteras, ≤ 0 o > 1000; comentario > 300; fechas inexistentes o con formato inválido.

## Edge cases

- Dos registros con la misma fecha → vigente el último cargado.
- Registro con fecha futura → se acepta (no hay restricción) y pasa a ser vigente.
- Ejercicio gimnástico con registros viejos en kg (cambió de modo) → se muestran como "— reps" / "Sin marca".
- Registro gimnástico sin reps → válido; se muestra "— reps"; en la Home "Sin marca" si es el vigente.
- Se borra la vigente → la base pasa a ser la siguiente (REG-A7) _(enmienda 2026-12-22, spec 018)_.
- Editar un registro mientras otro dispositivo lo borra → el formulario queda sin efecto (el registro ya no existe); no se crea uno nuevo.

## Fuera de alcance

- Gráfico de progresión (backlog 008).
- Adjuntar videos o fotos a un registro.
- Registros de entrenamientos completos. Las series sueltas de un RM son de la spec 018 _(enmienda 2026-12-22)_.
