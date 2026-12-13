import { type Action, useAction } from './useAction';

export type AuthActionKind = 'email' | 'google';
export type AuthAction = Action<AuthActionKind>;

/** Acción única de las pantallas de identidad: email o Google. */
export function useAuthAction(): AuthAction {
  return useAction<AuthActionKind>();
}
