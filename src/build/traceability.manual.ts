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
};

// v2 (DEC-5): criterios que las specs ya fijan y su tarea de docs/ACTION_PLAN.md todavía no
// implementó. Valen solo mientras la tarea siga abierta y ningún test los cite: al
// escribir el primer test que nombra uno, se lo saca de acá (lo exige el gate).
export const PENDING_CRITERIA: Readonly<Record<string, string>> = {
  'EJE-A23': 'FE-11',
  'EJE-A24': 'FE-11',
  'EJE-A25': 'FE-11',
  'CAT-A1': 'FE-13',
  'CAT-A2': 'DATA-11',
  'CAT-A3': 'FE-13',
  'CAT-A4': 'FE-13',
  'CAT-A5': 'FE-13',
  'CAT-A6': 'FE-13',
  'CAT-A7': 'FE-12',
  'CAT-A8': 'FE-12',
  'CAT-A9': 'DATA-10',
  'CAT-A10': 'FE-12',
  'CAT-A11': 'FE-12',
  'CAT-A12': 'DATA-10',
  'CAT-A13': 'FE-12',
  'CAT-A14': 'FE-12',
  'CAT-A15': 'FE-12',
  'CAT-A16': 'FE-12',
  'CAT-A17': 'DATA-8',
  'CAT-A18': 'DATA-8',
  'EST-A1': 'FE-14',
  'EST-A2': 'FE-14',
  'EST-A3': 'FE-14',
  'EST-A4': 'FE-14',
  'EST-A5': 'FE-14',
  'EST-A6': 'FE-14',
  'EST-A7': 'FE-14',
  'GRA-A1': 'FE-15',
  'GRA-A2': 'FE-15',
  'GRA-A3': 'FE-15',
  'GRA-A4': 'FE-15',
  'GRA-A5': 'FE-15',
  'GRA-A6': 'FE-15',
  'GRA-A7': 'FE-15',
  'GRA-A8': 'FE-15',
  'APA-A12': 'FE-16',
};
