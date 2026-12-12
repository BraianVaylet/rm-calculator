import type { TimestampLike } from './converters';

// createdAt de un documento → ms. Un serverTimestamp pendiente llega como null y
// cuenta como "ahora" (004 tech §2), pero un "ahora" fijo: la hora que usó esta
// app al escribirlo o, si no la conoce (p. ej. escrituras pendientes que
// sobrevivieron a una recarga), la primera vez que lo ve. Así el orden en
// pantalla no salta entre emisiones. No se usa `serverTimestamps: 'estimate'`
// del SDK: la redondea al segundo, y un registro nuevo quedaba debajo de uno
// confirmado del mismo segundo.

export type PendingClock = {
  /** Hora con la que esta app escribió el documento `id`. */
  remember(id: string, ms: number): void;
  resolve(id: string, createdAt: TimestampLike): number;
};

export function createPendingClock(now: () => number = Date.now): PendingClock {
  const local = new Map<string, number>();
  return {
    remember(id, ms) {
      local.set(id, ms);
    },
    resolve(id, createdAt) {
      if (createdAt) {
        local.delete(id);
        return createdAt.toMillis();
      }
      let time = local.get(id);
      if (time === undefined) {
        time = now();
        local.set(id, time);
      }
      return time;
    },
  };
}
