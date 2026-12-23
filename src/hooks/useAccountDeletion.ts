import { useCallback, useRef, useState } from 'react';
import { type SessionUser, useAuthFlow } from '../app/session';
import { useRepositories } from '../data/RepositoriesContext';
import { AppError, toAppError } from '../domain/errors';
import { VALIDATION_MESSAGES } from '../domain/schemas';

export type DeletionStep = 'idle' | 'confirm' | 'password';

export type AccountDeletion = {
  step: DeletionStep;
  busy: boolean;
  /** Error del camino de Google o de la falta de señal: va al banner de la pantalla. */
  error: AppError | null;
  /** Error con el modal de contraseña abierto que no es del campo (002 plan, decisión 3). */
  modalError: AppError | null;
  password: string;
  setPassword(value: string): void;
  passwordError: string | null;
  /** Sube en cada intento fallido: la pantalla vuelve a enfocar el campo vacío. */
  attempt: number;
  ask(): void;
  confirm(): void;
  submitPassword(): void;
  cancel(): void;
};

// Baja de cuenta (002 tech §2): reautenticar → borrar datos → borrar identidad.
// Con `blocked` (escrituras sin sincronizar, CTA-A8) no se abre y lo abierto se cierra.
export function useAccountDeletion(user: SessionUser, blocked: boolean): AccountDeletion {
  const { auth, account } = useRepositories();
  const { endSession } = useAuthFlow();
  const running = useRef(false);
  const [step, setStep] = useState<DeletionStep>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [modalError, setModalError] = useState<AppError | null>(null);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Ajuste durante el render: una escritura nueva con un diálogo abierto lo cierra.
  if (blocked && step !== 'idle' && !busy) close();

  // Al cerrar no queda la contraseña en memoria (security review FE-6).
  function close() {
    setStep('idle');
    setPassword('');
  }

  const retryPassword = useCallback((message: string | null) => {
    setStep('password');
    setPassword('');
    setPasswordError(message);
    setAttempt((n) => n + 1);
  }, []);

  const run = useCallback(
    async (pass?: string) => {
      if (running.current) return;
      running.current = true;
      setBusy(true);
      setError(null);
      setModalError(null);
      setPasswordError(null);
      try {
        await auth.reauthenticate(pass);
        await account.deleteAllData(user.uid);
        await endSession(() => auth.deleteAccount());
        // La sesión pasa a null y las guardas llevan al login (CTA-A7).
      } catch (thrown) {
        const failure = toAppError(thrown);
        if (failure.code === 'CANCELLED') setStep('idle');
        else if (failure.code === 'BAD_CREDENTIALS' && pass !== undefined) {
          retryPassword(failure.message);
        } else if (failure.code === 'REAUTH_REQUIRED' && user.provider === 'password') {
          retryPassword(null);
        } else if (pass !== undefined) setModalError(failure);
        else {
          setStep('idle');
          setError(failure);
        }
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [auth, account, endSession, user.uid, user.provider, retryPassword],
  );

  return {
    step,
    busy,
    error,
    modalError,
    password,
    setPassword,
    passwordError,
    attempt,
    ask() {
      // Con `blocked`, el ajuste de arriba lo vuelve a cerrar en el mismo render.
      setError(null);
      setStep('confirm');
    },
    confirm() {
      if (running.current) return;
      if (!navigator.onLine) {
        setStep('idle');
        setError(new AppError('NETWORK'));
        return;
      }
      if (user.provider === 'google') {
        void run();
        return;
      }
      setModalError(null);
      setPassword('');
      setPasswordError(null);
      setStep('password');
    },
    submitPassword() {
      if (password === '') {
        setPasswordError(VALIDATION_MESSAGES.passwordRequired);
        return;
      }
      void run(password);
    },
    cancel() {
      if (!running.current) close();
    },
  };
}
