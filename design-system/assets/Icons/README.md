# Icons

El set completo de la app: 28 íconos de una sola línea, `viewBox 24`, `fill: none`, `stroke-width: 2`, puntas y uniones redondeadas. Mismo estilo que Lucide/Feather, así que un ícono nuevo se puede copiar de ahí sin que se note.

**En el código no se usan estos archivos.** Los íconos van inline, en un wrapper `<Icon>` con `stroke="currentColor"`, para que hereden el color del contexto: `ink-muted` en un `IconButton`, `danger` en un `Alert`, `on-accent` dentro de un botón primario. Estos `.svg` son la copia de referencia y por eso llevan la tinta escrita, `#0a0a0a` (el `ink` del tema claro): sólo para que la miniatura se vea acá.

Tamaños de uso: 14px junto a texto chico (flags de una fila), 16–18px dentro de un botón, 20px en un `IconButton`, 36px en un `EmptyState`.

Dominio: `barbell` es el ícono del producto y aparece en el `EmptyState` de la lista y en «Mis Series»; `zap` significa siempre dolor o molestia y va en `danger`; `message-square` siempre observación, en `ink-dim` en una fila y en `ink-muted` en el título de «Notas de la profe»; `user` es el acceso a «Tu cuenta» en el header (agregado 2026-12-12 desde Feather, spec 002 CTA-A1); `chart` abre «Estadísticas» en el header (agregado 2026-12-22 desde Feather, spec 015). En las filas de «Tu cuenta» (agregados 2026-12-23 desde Feather, spec 002 CTA-A13): `lock` el código de acceso, `share` compartir la app, `instagram` el perfil del box, `globe` la plataforma Don't Quit Program, `message-circle` las consultas por WhatsApp y `external-link` al final de lo que se abre en otra pestaña. En los títulos del detalle (agregados 2026-12-23, `FE-60`): `file-text` tus notas y `trending-up` el historial, desde Feather, y `calculator` la estimación, desde Lucide.
