// TEST-2: criterios que se verifican a mano, del todo o en parte (000 tech §9, nivel
// «Manual»). Una entrada acá no exime de tests: si el criterio tiene una parte
// automatizable, también tiene que aparecer en un test.

export type ManualCheck = { what: string; when: string };

export const MANUAL_CRITERIA: Readonly<Record<string, ManualCheck>> = {
  'FUN-A8': {
    what: 'Que cada pantalla se vea bien en claro y oscuro. El anti-parpadeo tiene test.',
    when: 'Cada pantalla nueva (web-design-guidelines) y REL-1',
  },
  'FUN-A9': {
    what: 'Foco visible y recorrido con teclado. Los nombres accesibles y los roles de alerta y estado los prueban los tests de componentes.',
    when: 'REL-1 (audit-website + Lighthouse de accesibilidad)',
  },
  'IDN-A16': {
    what: 'El link del email abre la página de Firebase, se define la contraseña y se entra con ella. La página la sirve Firebase y el envío tiene test.',
    when: 'REL-1, con el proyecto real',
  },
  'OFF-A9': {
    what: 'Datos coherentes con dos pestañas abiertas a la vez. La persistencia entre recargas tiene E2E.',
    when: 'REL-1',
  },
  'APA-A3': {
    what: 'Que cada pantalla y componente se vea bien en ambos temas. La paridad de tokens tiene test.',
    when: 'Cada pantalla nueva y REL-1',
  },
  'APA-A10': {
    what: 'Instalada en Android e iPhone: nombre, ícono maskable, vertical y sin barra. El manifest tiene test.',
    when: 'REL-1',
  },
  'MEJ-A4': {
    what: 'Instalada en Android e iPhone, las barras de estado y navegación siguen el tema elegido. Las metas y color-scheme tienen test.',
    when: 'REL-3',
  },
};

// v2 (DEC-5): criterios que las specs ya fijan y su tarea de docs/ACTION_PLAN.md todavía no
// implementó. Valen solo mientras la tarea siga abierta y ningún test los cite: al
// escribir el primer test que nombra uno, se lo saca de acá (lo exige el gate).
export const PENDING_CRITERIA: Readonly<Record<string, string>> = {
  'USO-A1': 'UI-8',
  'USO-A2': 'UI-8',
  'USO-A3': 'UI-8',
  'USO-A4': 'FE-31',
  'USO-A5': 'FE-31',
  'USO-A6': 'FE-32',
  'USO-A7': 'FE-32',
  'USO-A8': 'FE-32',
  'USO-A9': 'FE-32',
  'USO-A10': 'FE-33',
  'USO-A11': 'FE-33',
  'USO-A12': 'FE-33',
  'USO-A13': 'FE-34',
  'USO-A14': 'FE-40',
  'USO-A15': 'FE-34',
  'USO-A16': 'FE-41',
  'USO-A17': 'FE-39',
  'USO-A18': 'FE-42',
  'USO-A19': 'FE-43',
  'USO-A20': 'FE-44',
  'USO-A21': 'FE-44',
  'USO-A22': 'FE-44',
};
