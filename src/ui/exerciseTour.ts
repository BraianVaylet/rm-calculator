import type { TourStep } from './Tour';

/**
 * Tutorial de la página de un ejercicio (COM-A16), en el orden en que se recorre. `target` es el
 * `data-tour` de cada parte; la que no está en pantalla se saltea.
 */
export function exerciseTour(gimnastico: boolean): readonly TourStep[] {
  return [
    gimnastico
      ? {
          target: 'base',
          title: 'Tu máximo de reps',
          text: 'Es tu última marca cargada en este ejercicio.',
        }
      : {
          target: 'base',
          title: 'Tu RM base',
          text: 'Es tu última marca cargada. De acá salen todos los pesos de esta página.',
        },
    {
      target: 'dial',
      title: 'Cuánto cargar',
      text: 'Es el peso para el porcentaje elegido. El color y el nivel dicen qué tan pesada es la carga.',
    },
    {
      target: 'percents',
      title: 'Elegí el porcentaje',
      text: 'Tocá el que pide la clase y el peso cambia al instante.',
    },
    {
      target: 'options',
      title: 'Otro porcentaje y redondeo',
      text: 'Escribí cualquier otro porcentaje. «Aproximado» redondea al 0,5 kg más cercano.',
    },
    {
      target: 'share',
      title: 'Compartí tu marca',
      text: 'Arma una imagen con tu marca para subir a Instagram o Facebook.',
    },
    {
      target: 'notes',
      title: 'Mis notas',
      text: 'Lo que anotaste para tener en cuenta la próxima vez. Tocá para abrirlas.',
    },
    {
      target: 'coach',
      title: 'Notas de la profe',
      text: 'Sus indicaciones para hacer mejor este ejercicio. Tocá para abrirlas.',
    },
    {
      target: 'series',
      title: 'Mis Series',
      text: 'Anotá las repeticiones y el peso de cada serie. Si estiman un RM más alto que el tuyo, te avisa.',
    },
    {
      target: 'register',
      title: 'Registrá tus marcas',
      text: 'Cargá acá cada marca nueva. Se guarda aunque no tengas señal.',
    },
    {
      target: 'estimate',
      title: 'Estimación de RM',
      text: 'Poné el peso y las repeticiones de una serie, y te dice cuál sería tu RM.',
    },
    {
      target: 'history',
      title: 'Historial',
      text: 'Todas tus marcas, con el gráfico y cuánto cambió cada una.',
    },
    {
      target: 'manage',
      title: 'Editar o eliminar',
      text: 'El lápiz cambia los datos del ejercicio y el tacho lo elimina.',
    },
  ];
}
