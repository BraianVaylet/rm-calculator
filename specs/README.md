# Specs para el proyecto nuevo (derivadas de bv-cross)

Especificaciones **funcionales** (`spec.md`: qué y por qué) y **técnicas agnósticas de stack** (`tech.md`: arquitectura, contratos, reglas, algoritmos y tests) de todo lo que hace bv-cross en su estado objetivo (cuentas con email/Google, datos en la nube, offline-first). No nombran tecnologías: el stack se decide en el `plan.md` de cada feature.

## Cómo usarlas en la sesión nueva

1. Copiar esta carpeta al repo nuevo como `specs/` (y, si se quiere, `AI_WORKFLOW.md` de bv-cross para el proceso SDD).
2. Completar las **decisiones abiertas** (abajo) y registrarlas en `constitution.md` como enmienda si cambian un artículo.
3. Por cada feature, en orden: leer `spec.md` + `tech.md` → escribir `plan.md` (stack, archivos, dependencias justificadas, verificación constitucional, tabla criterio → test) → `tasks.md` (pares test → implementación) → implementar con TDD.
4. Gate de cada tarea: typecheck + tests verdes (Art. VII).

## Índice

| Archivo | Contenido |
| --- | --- |
| [`constitution.md`](constitution.md) | Principios no negociables (mobile-first, tokens, deps mínimas, seguridad, plataforma acotada, dark mode, verificación, TDD, idioma) |
| [`design-system.md`](design-system.md) | Tokens de color (claro/oscuro), acento derivado, tipografía, espaciado, componentes, patrones, formato |
| [`000-fundaciones/`](000-fundaciones/) | Mapa de pantallas, guardas de ruta, 404 · arquitectura en capas, puertos, modelo de datos, límites, catálogo de errores, autorización, entornos, hosting/CSP/caché, estrategia de tests, CI |
| [`001-identidad/`](001-identidad/) | Registro email, Google, login, recuperación, sesión, alias derivado |
| [`002-cuenta/`](002-cuenta/) | Pantalla "Tu cuenta", cerrar sesión limpiando el dispositivo, eliminar cuenta con reautenticación |
| [`003-ejercicios/`](003-ejercicios/) | Precarga idempotente de 11 ejercicios, Home, alta, renombrar, metadatos (gimnástico/observación/dolor), borrado en cascada, imágenes de técnica |
| [`004-registros/`](004-registros/) | Historial, marca vigente, alta/edición/borrado, regla "no borrar el único registro" |
| [`005-calculadora/`](005-calculadora/) | Porcentajes, % libre, redondeo persistente, base elegible, disco con escala de esfuerzo |
| [`006-offline/`](006-offline/) | Offline-first, escrituras encoladas, indicador de pendientes, app shell offline |
| [`007-apariencia-instalable/`](007-apariencia-instalable/) | Tema claro/oscuro sin parpadeo, selector de acento, instalación PWA (Android + iOS) |
| [`008-grafico-progresion/`](008-grafico-progresion/) | Gráfico de progresión en el detalle (v2) |
| [`009-catalogo/`](009-catalogo/) | Admin (profe), catálogo compartido, ejercicios huérfanos (v2) |
| [`010-estimacion-rm/`](010-estimacion-rm/) | Estimación de RM con peso × repeticiones (v2) |
| [`011-estadisticas/`](011-estadisticas/) | Estadísticas: % de evolución por período, desde el inicio |
| [`012-profe-y-arranque/`](012-profe-y-arranque/) | Rol del profe visible, ejercicio público o privado, estadísticas de atletas, ícono, barras del sistema y arranque instantáneo |
| [`013-aviso-instalar/`](013-aviso-instalar/) | Aviso para instalar la app: «Cancelar», «No volver a preguntar» y abrirla con Chrome |
| [`014-atletas-buscador/`](014-atletas-buscador/) | Estadísticas de atletas: lista con buscador y orden, y vista propia de cada atleta |
| [`015-uso-diario/`](015-uso-diario/) | Porcentajes a la vista, registrar con confirmación, inicio con lo propio primero, navegación y compartir la app |
| [`016-codigo-acceso/`](016-codigo-acceso/) | Código de acceso que publica y renueva el profe, y alias editable |
| [`017-lecturas-y-ejercicios/`](017-lecturas-y-ejercicios/) | Leer del servidor solo lo que cambió, cupo agotado y estadísticas por ejercicio |
| [`018-series/`](018-series/) | Series (repeticiones × carga) dentro de cada RM, historial que las despliega y aviso de RM estimado |
| [`019-compartir-y-tutorial/`](019-compartir-y-tutorial/) | Compartir la app (atletas) y las marcas en redes, tutorial del ejercicio y orden «Sin marca» |

Prefijos de criterios: `FUN` (000), `IDN` (001), `CTA` (002), `EJE` (003), `REG` (004), `CAL` (005), `OFF` (006), `APA` (007), `GRA` (008), `CAT` (009), `EST` (010), `STA` (011), `MEJ` (012), `INS` (013), `ATL` (014), `USO` (015), `ACC` (016), `LEC` (017), `SER` (018), `COM` (019).

## Orden de implementación sugerido

1. **000** — repo, gate de tipos y tests, emuladores, dominio base (límites, errores), shell y design system.
2. **007** (tema/acento) — temprano porque todo lo visual depende de él; la parte de instalación puede ir al final.
3. **001** → **003** (precarga incluida) → **004** → **005** → **002** → **006** → resto de **007**.

006 condiciona el diseño de la capa de datos desde el día 1 (escrituras sin esperar al servidor, sin transacciones con lectura): leer su `tech.md` antes de planificar 003.

## Decisiones abiertas para el `plan.md` de fundaciones

- [x] **Nombre y marca del producto** (2026-12-23: «RM DN'T-QT.», `DEC-8`; antes «RM-DQ», `DEC-2`) (logo, ícono de dominio, acento por defecto). Las specs usan textos de bv-cross ("BV Cross", "Tus RMs y cargas…"); ajustar si cambia.
- [ ] **Plataforma de identidad + datos + hosting** que cumpla: Google + email/contraseña, una cuenta por email, anti-enumeración, reglas de autorización declarativas o capa de servidor equivalente, offline-first (006 tech §1), emuladores locales.
- [ ] **Acceso a datos:** cliente directo bajo reglas de la plataforma vs. API propia. Cualquiera sirve si cumple Art. IV y 006.
- [ ] **Región** de los datos (cercana a Sudamérica; suele ser irreversible).
- [ ] **Framework de UI, estilos, router, runner de tests, validación de esquemas.**
- [ ] **Anti-abuso del cliente** (atestación / rate limiting) y alertas de presupuesto.

## Qué quedó afuera a propósito

- Cuentas por alias + pregunta de seguridad (modelo legado de bv-cross, reemplazado por email/Google).
- Migración de datos desde la versión legada y aviso de cierre de la versión vieja.
- Selección de backend por variable de entorno.

## Assets a copiar desde bv-cross

- Imágenes de técnica: `client/assets/*.png` (fuente) o `client/public/exercises/*.webp` (optimizadas).
- Íconos de la app: `client/public/favicon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (reemplazar si cambia la marca).
- Paths SVG de íconos: archivo `Icons` en `client/src/components/` de bv-cross (estilo Lucide, trazo 2).
