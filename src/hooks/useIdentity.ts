import { useMemo } from 'react';
import type * as z from 'zod/mini';
import { useAuthFlow } from '../app/session';
import type { AuthUser } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { aliasFromProfile } from '../domain/alias';
import { fromZodError } from '../domain/errors';
import { todayLocal } from '../domain/format';
import {
  type LoginInput,
  loginSchema,
  type RegisterInput,
  type ResetInput,
  registerSchema,
  resetSchema,
} from '../domain/schemas';

export type Identity = {
  register(values: RegisterInput): Promise<void>;
  signInWithEmail(values: LoginInput): Promise<void>;
  signInWithGoogle(): Promise<void>;
  sendPasswordReset(values: ResetInput): Promise<void>;
};

/** Valida con el esquema; si falla, AppError('VALIDATION') con todos los campos juntos. */
function parse<S extends z.ZodMiniType>(schema: S, values: unknown): z.output<S> {
  const result = schema.safeParse(values);
  if (!result.success) throw fromZodError(result.error);
  return result.data;
}

// Acciones de identidad para las pantallas (001 tech §3–§5). Todo acceso
// exitoso precarga la cuenta (idempotente) y vuelve a resolver la sesión para
// que el alias guardado gane sobre el provisorio.
export function useIdentity(): Identity {
  const { auth, account } = useRepositories();
  const { refresh, rememberAlias } = useAuthFlow();

  return useMemo(() => {
    const enter = async (user: AuthUser, alias: string) => {
      await account.ensureSeeded(user.uid, alias, todayLocal());
      await refresh(user);
    };
    const enterWithProfile = (user: AuthUser) =>
      enter(user, aliasFromProfile(user.displayName, user.email));

    return {
      async register(values) {
        const { alias, email, password } = parse(registerSchema, values);
        // Antes de crear la cuenta: si esta precarga falla, la completa la sesión
        // con este alias y no con el del email.
        rememberAlias(alias);
        const user = await auth.registerWithEmail({ alias, email, password });
        await enter(user, alias);
      },
      async signInWithEmail(values) {
        const { email, password } = parse(loginSchema, values);
        await enterWithProfile(await auth.signInWithEmail(email, password));
      },
      async signInWithGoogle() {
        const user = await auth.signInWithGoogle();
        // null: se canceló o arrancó un redirect; la vuelta la procesa la sesión.
        if (user) await enterWithProfile(user);
      },
      async sendPasswordReset(values) {
        const { email } = parse(resetSchema, values);
        await auth.sendPasswordReset(email);
      },
    };
  }, [auth, account, refresh, rememberAlias]);
}
