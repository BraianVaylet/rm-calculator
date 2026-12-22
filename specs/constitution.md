# Constitución

Principios no negociables del proyecto. Son **independientes del stack**: el `plan.md` de cada feature elige tecnologías y debe verificarse contra estos artículos antes de implementar. Se enmienda solo con decisión explícita, registrada en el historial al final.

## Artículo I — Mobile-first real

Todo el contenido vive en una columna centrada de **28 rem (448 px) de ancho máximo**. Cada pantalla es usable con una mano, desde el celular, en el gimnasio. Si una feature no funciona bien en ese contexto, no entra.

## Artículo II — Tokens semánticos, siempre

Nunca colores crudos en componentes. Solo tokens semánticos (`base`, `surface`, `ink-muted`, `accent`, `accent-ink`, `load-1`…`load-5`, …) definidos una única vez. **`design-system/` (raíz del repo) es el documento canónico** y manda sobre cualquier preferencia puntual. La escala de carga `load-1..5` es la única paleta de datos y vive en los tokens, no calculada en runtime.

## Artículo III — Dependencias mínimas y justificadas

- Sin librerías de componentes de UI, ni de íconos, ni de gráficos: componentes e íconos propios.
- Sin capas de abstracción de terceros sobre la persistencia (ORM o equivalentes): el acceso a datos se escribe a mano sobre el SDK/driver oficial de la plataforma elegida.
- Cada dependencia nueva (producción o desarrollo) se justifica en el `plan.md` que la introduce: qué aporta, por qué no se hace a mano, costo en tamaño y superficie de ataque.

## Artículo IV — Seguridad innegociable

1. **Denegar por defecto.** Todo acceso a datos que no esté permitido explícitamente se niega.
2. **Ownership verificado del lado confiable.** Toda lectura o escritura de datos de usuario exige que la identidad autenticada sea la dueña del dato. La autorización la impone el servidor o la plataforma de datos, **nunca el cliente**. _(v3)_ La única excepción es el **catálogo compartido**: lo lee cualquier identidad autenticada **y habilitada** _(v4: si hay un código de acceso publicado, la que cargó el vigente)_ y lo escribe solo una cuenta con rol de administrador, rol que se asigna fuera de la app y que la capa confiable verifica en cada escritura. El rol no da acceso a datos de otros usuarios.
3. **Validación en dos capas.** Toda entrada se valida en el cliente (UX y forma) y en la capa confiable (autoridad final: tipos, campos permitidos, límites). Los límites viven en **un único módulo de dominio**; tests automáticos garantizan que ambas capas coinciden.
4. **Credenciales delegadas.** La app no almacena contraseñas propias: la identidad la gestiona un proveedor de identidad (email + contraseña y Google). La recuperación de cuenta es solo por email.
5. **Anti-abuso.** Protección contra enumeración de cuentas, rate limiting / atestación del cliente en el acceso a los servicios, alertas de presupuesto.
6. **Secretos fuera del repo y del bundle.** La configuración pública del cliente no contiene secretos; credenciales de servicio y tokens de deploy nunca se commitean.
7. **Reglas de acceso testeadas.** Ninguna regla de autorización se despliega sin tests del caso permitido y del denegado.
8. **Endurecimiento HTTP.** CSP estricta, cabeceras de seguridad, `frame-ancestors 'none'`, respuestas con datos de usuario nunca cacheables por intermediarios.

## Artículo V — Plataforma acotada

- Una sola plataforma de backend (identidad + datos + hosting): **Firebase** (Authentication, Cloud Firestore accedido desde el cliente bajo Security Rules, Hosting). Sin Cloud Functions. Sumar otro servicio externo requiere enmienda.
- Desarrollo y tests corren contra **emuladores o instancias locales**, nunca contra el entorno real. Producción y desarrollo están separados.
- Los cambios de forma de los datos son retrocompatibles o vienen con una migración versionada y testeada.

## Artículo VI — Dark mode de primera clase

Cada feature visual funciona en claro y oscuro desde el primer commit, **sin parpadeo al cargar**. Criterio implícito de toda spec visual: "se ve correcto en claro y oscuro".

## Artículo VII — Verificación permanente

Chequeo de tipos estricto y suite de tests verdes son condición para cerrar cualquier tarea, localmente y en CI. Ningún agente avanza a la tarea siguiente con el gate roto.

## Artículo VIII — Desarrollo guiado por tests (TDD)

1. Todo código de producción nace de un test que falla: **rojo → verde → refactor**.
2. Un bug se corrige escribiendo primero el test que lo reproduce.
3. Alcance obligatorio: lógica de dominio, acceso a datos (contra emuladores), reglas de autorización (permitido y denegado) y componentes con comportamiento (interacción, carga, error).
4. Excepciones declaradas explícitamente en `tasks.md`: estilos puros, assets y configuración sin lógica.
5. Los tests verifican comportamiento observable, no detalles de implementación. Nunca contra servicios reales ni datos de usuarios reales.
6. `tasks.md` ordena cada tarea como par test → implementación y nombra el test que la verifica.

## Artículo IX — Idioma y tono

Interfaz en español rioplatense (voseo), tono cercano, directo y motivador. Números y fechas con formato `es-AR`.

## Historial de enmiendas

- **v1** — Constitución inicial del proyecto nuevo, derivada de bv-cross (Enmienda 1 de bv-cross) y reescrita sin referencias de stack.
- **v2** (2026-12-12, `DEC-1`/`DEC-3`) — Art. V fija Firebase como plataforma única, sin Cloud Functions. Art. II: `design-system/` reemplaza a `specs/design-system.md` como documento canónico (paleta blanco/negro, 5 acentos neón con cian por defecto, Archivo + IBM Plex Mono, escala de carga `load-1..5`, foco monocromo). Fuentes self-hosted para cumplir la CSP y el uso offline. Ver `docs/BITACORA.md`.
- **v3** (2026-12-13, `DEC-4`/`DEC-5`) — Art. IV.2: excepción del catálogo compartido del profe (spec 009), de lectura para toda cuenta autenticada y escritura solo del admin. El rol de admin se asigna fuera de la app y no da acceso a datos de otros usuarios. Ver `docs/BITACORA.md`.
- **v4** (2026-12-22, `DEC-6`) — Art. IV.2: el catálogo lo lee una cuenta autenticada **y habilitada** con el código de acceso vigente (spec 016). Sin código publicado, toda cuenta autenticada. La comparación la hace la capa confiable, y el código solo lo lee el admin.
