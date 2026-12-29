<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
  <img src="docs/images/hero-light.webp" alt="RM DN'T-QT. Tus RMs y cargas, listos para entrenar. Tres pantallas de la app: tus ejercicios, la calculadora de cargas y el historial." width="100%">
</picture>

<br><br>

[![CI](https://github.com/BraianVaylet/rm-calculator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/BraianVaylet/rm-calculator/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?logo=firebase&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--first-5A0FC8?logo=pwa&logoColor=white)

**Registrá tus RMs y calculá en segundos cuánto cargar en la barra.**

[Funciones](#funciones) · [Arquitectura](#arquitectura) · [Instalación](#instalación) · [Calidad](#calidad) · [Documentación](#documentación)

</div>

---

## Sobre el proyecto

El coach dice «3 × 5 al 80 %» y el atleta necesita saber **ya** qué peso poner. RM DN'T-QT. es una webapp instalable para atletas de CrossFit que resuelve esa cuenta: abrís el ejercicio, tocás el porcentaje y ves el peso.

Todo el diseño parte de un requisito: **se usa de pie, con una mano, entre series y con mala señal.** De ahí salen la columna única, las cifras grandes, los controles de 44 px como mínimo y el funcionamiento sin conexión.

La app es de uso exclusivo del box Don't Quit.

## Capturas

<table>
  <tr>
    <td align="center" width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/inicio-dark.webp">
        <img src="docs/images/inicio-light.webp" alt="Lista de ejercicios con la marca vigente de cada uno">
      </picture>
    </td>
    <td align="center" width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/calculadora-dark.webp">
        <img src="docs/images/calculadora-light.webp" alt="Calculadora: el 80 % de un RM de 117,5 kg son 94 kg">
      </picture>
    </td>
    <td align="center" width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/historial-dark.webp">
        <img src="docs/images/historial-light.webp" alt="Historial de un ejercicio con su gráfico de progresión">
      </picture>
    </td>
    <td align="center" width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/atletas-dark.webp">
        <img src="docs/images/atletas-light.webp" alt="Vista del profe con la lista de atletas y su última marca">
      </picture>
    </td>
  </tr>
  <tr>
    <td align="center"><strong>Tus ejercicios</strong></td>
    <td align="center"><strong>Calculadora</strong></td>
    <td align="center"><strong>Historial</strong></td>
    <td align="center"><strong>Vista del profe</strong></td>
  </tr>
</table>

<sub>Las capturas usan personas y marcas ficticias, cargadas en los emuladores locales.</sub>

## Funciones

**Para atletas**

- **Calculadora de cargas:** porcentajes de un toque, porcentaje libre y redondeo exacto o al 0,5 kg más cercano, con una escala de cinco niveles de esfuerzo.
- **Historial y progresión:** todas las marcas con fecha, comentario y gráfico. Los ejercicios gimnásticos se miden en repeticiones.
- **Series:** repeticiones y carga entre un RM y el siguiente, con aviso cuando el RM estimado ya subió.
- **Estimación de RM:** a partir de un peso y sus repeticiones, con la fórmula de Brzycki.
- **Estadísticas:** evolución por ejercicio y promedio del período.
- **Sin conexión:** consultar, calcular y registrar funciona igual, y los cambios se sincronizan al volver la señal.
- **A tu gusto:** tema claro u oscuro, seis colores de acento e instalación en Android y iPhone.

**Para el profe**

- **Catálogo compartido:** los ejercicios del box, con indicaciones técnicas para cada uno.
- **Seguimiento:** marcas por atleta y por ejercicio, con buscador.
- **Código de acceso:** se publica y se renueva desde la app para que solo entre quien entrena en el box.

## Tecnología

| Área | Herramientas |
| --- | --- |
| Interfaz | React, React Router, TypeScript en modo `strict` |
| Estilos | CSS propio sobre tokens de diseño, sin librerías de componentes, íconos ni gráficos |
| Datos e identidad | Firebase Authentication y Cloud Firestore, con Security Rules |
| Validación | Zod |
| PWA | Vite PWA y Workbox |
| Tests | Vitest, Testing Library, Playwright y Firebase Emulator Suite |
| Herramientas | Vite, pnpm, Biome y GitHub Actions |

## Arquitectura

La interfaz solo conoce el dominio y los puertos. Firebase queda aislado en sus adaptadores.

```mermaid
flowchart LR
    UI["Interfaz<br/>pages · ui · hooks"] --> P["Puertos<br/>data/ports.ts"]
    UI --> D["Dominio<br/>reglas puras, sin I/O"]
    P --> D
    A["Adaptadores<br/>data/firebase"] -. implementan .-> P
    A --> D
    A --> F[("Firebase<br/>Auth · Firestore")]
```

- **Offline-first:** ninguna escritura de marcas espera al servidor para actualizar la pantalla.
- **Límites en un solo lugar:** `src/domain/limits.ts` alimenta la validación del cliente y los tests de las reglas de Firestore.
- **Dependencias mínimas:** cada una se justifica en el plan que la incorpora y se fija en su versión exacta.

```text
src/
├── domain/        Cálculos, límites y reglas de negocio
├── data/          Puertos y adaptadores de Firebase
├── app/           Rutas, sesión, tema y arranque
├── pages/         Pantallas
├── ui/            Componentes
├── hooks/         Estado y acciones de las pantallas
└── styles/        Tokens y estilos, copiados de design-system/
design-system/     Tokens, componentes y marca
specs/             Qué hace cada función y cómo se verifica
tests/             Integración y reglas de Firestore, contra emuladores
e2e/               Recorridos completos con Playwright
```

## Instalación

### Requisitos

- [Node.js](https://nodejs.org/) 24 o posterior
- [pnpm](https://pnpm.io/installation) 11
- [Java](https://adoptium.net/) 21, para los emuladores de Firebase

### Puesta en marcha

```bash
git clone https://github.com/BraianVaylet/rm-calculator.git
cd rm-calculator
pnpm install
```

Levantá los emuladores en una terminal:

```bash
pnpm emulators
```

Y en otra, cargá los datos de prueba y arrancá la app:

```bash
pnpm seed
pnpm dev
```

La app queda en <http://127.0.0.1:5173>. `pnpm seed` muestra las cuentas ficticias con las que entrar.

> [!NOTE]
> Para desarrollar no hace falta un proyecto de Firebase ni un archivo `.env`: la app se conecta sola a los emuladores. Los datos se pierden al cerrarlos.

### Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo |
| `pnpm emulators` | Emuladores de Firebase, con su panel en el puerto 4000 |
| `pnpm seed` | Cuentas y marcas de prueba; con `--limpiar`, borra antes lo que haya en los emuladores |
| `pnpm build` | Build de producción |
| `pnpm lint` | Lint y formato |
| `pnpm typecheck` | Chequeo de tipos |
| `pnpm test` | Suite completa, con emuladores |
| `pnpm test:unit` | Dominio y componentes, sin emuladores |
| `pnpm test:e2e` | Recorridos completos con Playwright |

La primera vez, los tests E2E necesitan el navegador: `pnpm exec playwright install chromium`.

## Calidad

- **Desarrollo guiado por tests:** cada cambio de comportamiento empieza por un test que falla.
- **Trazabilidad:** cada criterio de aceptación apunta a los tests que lo verifican, en [`docs/TRAZABILIDAD.md`](docs/TRAZABILIDAD.md).
- **Integración continua:** cada pull request pasa por lint, tipos, tests, build, presupuesto de tamaño y E2E.
- **Accesibilidad:** contraste mínimo de 4,5:1 en textos, foco visible y soporte para movimiento reducido.

## Seguridad y privacidad

- Las reglas de Firestore **niegan todo por defecto** y se prueban en los casos permitidos y en los denegados.
- Cada atleta accede a sus propios datos y al catálogo del box. El profe puede consultar las marcas de los atletas, no modificarlas.
- Al cerrar sesión se borran los datos guardados en el dispositivo, y cada persona puede eliminar su cuenta desde la app.
- El desarrollo y los tests corren contra emuladores, nunca contra datos reales.
- La configuración de cada entorno queda fuera del repositorio. [`.env.example`](.env.example) lista las variables, sin valores.

Si encontrás una vulnerabilidad, no publiques los detalles en un issue: escribile al autor desde [su perfil de GitHub](https://github.com/BraianVaylet).

## Documentación

| Documento | Contenido |
| --- | --- |
| [Constitución](specs/constitution.md) | Principios no negociables del proyecto |
| [Especificaciones](specs/README.md) | Qué hace cada función, sus criterios y sus contratos técnicos |
| [Design system](design-system/README.md) | Tokens, componentes, tono y accesibilidad |
| [Plan de acción](docs/ACTION_PLAN.md) | Tareas hechas y pendientes |
| [Bitácora](docs/BITACORA.md) | Decisiones tomadas y su porqué |

## Contribuir

1. Creá una rama desde `development`.
2. Escribí primero el test y después el código.
3. Subí la versión en `package.json`.
4. Verificá que `pnpm lint`, `pnpm typecheck` y `pnpm test` terminen sin errores.
5. Abrí el pull request contra `development`.

## Créditos y licencia

- **Desarrollo:** [Braian Vaylet](https://github.com/BraianVaylet).
- **Logo:** adaptado de «crossed fingers», de EmojiOne Monotone (JoyPixels), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Tipografía:** [Montserrat](https://fonts.google.com/specimen/Montserrat), con licencia SIL Open Font License 1.1.
- **Don't Quit:** el nombre y el logo pertenecen al box.

Este repositorio no incluye una licencia de código abierto. Para usar, copiar o distribuir el código hace falta la autorización del autor.

<br>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/dont-quit-dark.webp">
    <img src="docs/images/dont-quit-light.webp" alt="Don't Quit" width="150">
  </picture>
</div>
