---
name: cerrar-tarea
description: Cierra una tarea de docs/ACTION_PLAN.md - verifica el gate, marca [x] con nota y escribe la entrada en docs/BITACORA.md. Usar al terminar cualquier tarea del plan (DEC-, INF-, DOM-, UI-, DATA-, FE-, TEST-, SEC-, REL-) o cuando el autor dice "cerrá la tarea", "anotá en la bitácora".
argument-hint: <ID de la tarea, ej. DOM-1>
---

# Cerrar tarea

Cierra la tarea `$ARGUMENTS` del plan de acción.

## 1. Verificar el gate (Art. VII)

Correr `pnpm lint`, `pnpm typecheck` y `pnpm test`. Si algo falla, **no se cierra**: reportar el error exacto y parar. Excepción: tareas sin código (`DEC-*`, 👤) — decirlo explícitamente.

Si la tarea no tiene el DoD cumplido punto por punto, listar lo que falta y preguntar si se cierra igual (queda `[~]`) o se sigue.

## 2. Marcar en `docs/ACTION_PLAN.md`

- Cambiar `[ ]` o `[~]` por `[x]` en el encabezado de la tarea.
- Agregar debajo del encabezado una nota en cursiva entre paréntesis, como en bv-bahia-archers-league: `_(Hecho. <qué quedó>, <números: tests, cobertura, KB>, <mutaciones probadas si hubo>. Ver BITACORA.md.)_`

## 3. Entrada en `docs/BITACORA.md`

Agregar **arriba de todo** (debajo del separador del encabezado), con la fecha de hoy:

```markdown
## AAAA-MM-DD · `ID` — Título en lenguaje llano

**Autor:** <modelo(s) que trabajaron y en qué rol> · **Estado:** <completado en la rama `x` | en curso | falta verificación manual de …>.

Qué se hizo, en una o dos líneas.

**Decisiones:**
- **Decisión en negrita.** Por qué, y qué alternativa se descartó.

**Desvíos:** respecto del plan o de las specs, con su justificación (omitir si no hay).

**Tests:** cuántos, qué cubren, cuáles se vieron fallar primero, mutaciones probadas.

**Deuda:**
- Qué quedó abierto y el ID de la tarea que lo resolvería.
```

Reglas de la bitácora:
- **No** anotar detalle de implementación (está el código) ni listado de archivos (está el commit).
- **Sí** anotar decisiones que no estaban en la documentación, desvíos y deuda.
- Español rioplatense, frases cortas, sin relleno.
- Si una decisión cambia una spec o la constitución, decirlo y actualizar ese documento en la misma tarea.

## 4. Commit

Proponer (no ejecutar sin pedido) un commit en español con Conventional Commits que incluya el ID: `feat(dominio): límites y esquemas (DOM-1)`.
