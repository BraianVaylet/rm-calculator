# LoadDial

El resultado del cálculo: un disco de 168px cuyo arco crece con el porcentaje del RM y toma el color del nivel de carga (1 verde → 5 rojo).

Es la pieza central de «Detalle de ejercicio» y el único lugar donde la escala de carga ocupa área grande. Reemplaza al número suelto: el arco da la magnitud de un vistazo y el centro da la cifra exacta para poner en la barra.

## Lo que provee el consumidor
- `pct` (porcentaje activo), `rmKg` (RM base) y el peso ya redondeado; el exacto va abajo sólo si el redondeo lo cambió.
- `level`: 1 a 5, calculado del `pct` con la tabla de abajo, en `data-level` del arco.
- `aria-label` con porcentaje, RM, resultado y nivel: el disco es decorativo para el lector de pantalla y el texto del centro es el dato.

## Niveles
| Nivel | % del RM | Etiqueta | Token |
|---|---|---|---|
| 1 | ≤ 60 % | Liviana | `load-1` |
| 2 | 61–75 % | Moderada | `load-2` |
| 3 | 76–85 % | Media | `load-3` |
| 4 | 86–94 % | Pesada | `load-4` |
| 5 | ≥ 95 % | Máxima | `load-5` |

## Reglas
- **El nivel siempre viaja con su número o su palabra.** Los niveles 1, 2 y 3 se diferencian por tono y casi no por luminancia (1,06:1 entre adyacentes): el color solo no es legible para todos. El chip de abajo del disco es obligatorio.
- El arco es la única excepción a «el acento no ocupa área»: no es acento, es dato.
- Va arriba de `PercentGrid` (enmienda 2026-12-23, `FE-54`) y mide 168px: a 360×640 entran el resultado y los porcentajes sin desplazarse. La cifra es de 40px.
- El número grande va en `ink`, nunca en el color del nivel: a 40px un amarillo sobre blanco no llega a 3:1.
- El arco llena 0→100 % del círculo; por encima de 100 % se queda completo y el nivel se mantiene en 5.
- Con `prefers-reduced-motion` la transición del arco se apaga.
