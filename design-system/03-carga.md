# Escala de carga

Cinco niveles, de verde a rojo, para decir cuán pesada es una carga. Es el único sistema de color del producto además del acento, y a diferencia del acento **informa**: no se elige, no decora y no cambia con el gusto del usuario.

| Nivel | Estado | % del RM | Etiqueta en la app | Relleno | Texto | Tinte |
|---|---|---|---|---|---|---|
| 1 | Óptimo / completado | ≤ 60 % | Liviana | `load-1` `#2dc937` | `load-1-ink` | `load-1-soft` |
| 2 | En buen camino | 61–75 % | Moderada | `load-2` `#99c140` | `load-2-ink` | `load-2-soft` |
| 3 | Precaución / medio | 76–85 % | Media | `load-3` `#e7b416` | `load-3-ink` | `load-3-soft` |
| 4 | Riesgo / retraso | 86–94 % | Pesada | `load-4` `#db7b2b` | `load-4-ink` | `load-4-soft` |
| 5 | Crítico / detenido | ≥ 95 % | Máxima | `load-5` `#cc3232` | `load-5-ink` | `load-5-soft` |

Los cinco rellenos son los valores exactos de la especificación y son **idénticos en claro y en oscuro**: la escala es un dato, no una decisión de tema. Lo que cambia por tema es el texto (`load-N-ink`) y la opacidad del tinte (14 % en claro, 18 % en oscuro).

## Tres formas, tres usos

- **Relleno** (`load-N`): arco del `LoadDial`, pasos de `LoadScale` (el tick del `PercentGrid` se retiró en la v2, `UI-6`), llave numerada de la leyenda, punto de un chip sólido. Sobre un relleno, el texto va en `on-load` — salvo el nivel 5, el único que pide `on-load-5` (blanco).
- **Texto** (`load-N-ink`): etiqueta del nivel, cifra del nivel, ícono. Está derivado hasta 4,5:1 sobre `base`, `surface`, `raised` y sobre su propio tinte, así que se puede usar en cualquiera de los cuatro fondos.
- **Tinte** (`load-N-soft`): fondo del chip de nivel, siempre con `load-N-ink` encima.

Nunca uses `load-N` crudo como color de texto: a 13px, el amarillo del nivel 3 sobre blanco da 1,9:1.

## El color nunca va solo

Entre los niveles 1 y 2 hay 1,06:1 de diferencia de luminancia, y entre 2 y 3, 1,09:1. Es decir: un verde, un verde lima y un amarillo que **se distinguen sólo por tono**. Para alguien con deuteranopía o protanopía, o para cualquiera mirando un celular al sol en el gimnasio, son el mismo color.

La escala verde→rojo es un pedido explícito del producto y se conserva con sus valores exactos. La compensación es obligatoria y es parte del componente, no un extra:

1. **Todo indicador de carga muestra su nivel (`1`–`5`) o su palabra** (Liviana, Moderada, Media, Pesada, Máxima). El chip debajo del `LoadDial` no es opcional.
2. **El porcentaje siempre está a la vista**, que es el dato real y ordenado.
3. **La posición también informa**: en `LoadScale` y en `PercentGrid` el nivel se lee por cuántos pasos están encendidos y por el lugar en la grilla.

Lo que no se hace: una fila de puntos de color sin texto, una fila de lista teñida sólo con el nivel, o un ícono que cambie de color sin cambiar de etiqueta.

Si en algún momento se quiere una variante segura para daltonismo, va como un **tercer tema** al lado de claro y oscuro (con éxito y riesgo separados en el eje azul–naranja), no retiñendo estos cinco valores.

## El nivel desde el porcentaje

Una sola función, en un solo lugar:

```ts
export type LoadLevel = 1 | 2 | 3 | 4 | 5;

const LOAD_LEVELS: { max: number; level: LoadLevel; label: string }[] = [
  { max: 60, level: 1, label: 'Liviana' },
  { max: 75, level: 2, label: 'Moderada' },
  { max: 85, level: 3, label: 'Media' },
  { max: 94, level: 4, label: 'Pesada' },
  { max: Infinity, level: 5, label: 'Máxima' },
];

export function loadLevel(pct: number): { level: LoadLevel; label: string } {
  const hit = LOAD_LEVELS.find((l) => pct <= l.max) ?? LOAD_LEVELS[4];
  return { level: hit.level, label: hit.label };
}
```

Reglas del cálculo:

- Son **cinco escalones discretos**. No interpoles el color ni generes tonos intermedios: la etapa anterior calculaba un HSL continuo y eso hacía imposible nombrar el estado.
- Por encima de 100 % el nivel se queda en 5 y el arco del dial queda completo.
- Los umbrales son del producto, no del diseño: si cambian, cambian acá y el sistema los sigue.
