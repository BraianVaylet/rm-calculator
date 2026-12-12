# LoadScale

La escala de carga como barra de cinco pasos más su leyenda: el vocabulario de color del producto, de `load-1` a `load-5`.

Usala donde haga falta situar una carga sin el disco completo: cabecera de historial, resumen de una sesión, leyenda de ayuda. Los cinco valores son los de la especificación y son idénticos en los dos temas.

## Lo que provee el consumidor
- El nivel alcanzado (1 a 5): los pasos hasta ese nivel llevan `data-on="true"`, el resto queda en `raised`.
- Un `aria-label` que dice el nivel y su palabra.

## Niveles y tokens
| Nivel | Estado | Relleno | Texto | Tinte |
|---|---|---|---|---|
| 1 | Óptimo / completado | `load-1` | `load-1-ink` | `load-1-soft` |
| 2 | En buen camino | `load-2` | `load-2-ink` | `load-2-soft` |
| 3 | Precaución / medio | `load-3` | `load-3-ink` | `load-3-soft` |
| 4 | Riesgo / retraso | `load-4` | `load-4-ink` | `load-4-soft` |
| 5 | Crítico / detenido | `load-5` | `load-5-ink` | `load-5-soft` |

## Reglas
- **Relleno ≠ texto.** `load-N` es para rellenar (barra, arco, punto, llave numerada); como texto usá `load-N-ink`, derivado hasta 4.5:1 sobre `base`, `surface`, `raised` y su propio tinte.
- Sobre un relleno, el texto es `on-load` salvo en el nivel 5, que pide `on-load-5` (blanco).
- La escala es verde→rojo por pedido explícito del producto: no es segura para daltonismo por sí sola, así que **cada indicador lleva su número de nivel o su palabra**. Nunca una fila de puntos de color sin texto.
- No inventes niveles intermedios ni interpoles el color: son cinco escalones, no un degradado.
