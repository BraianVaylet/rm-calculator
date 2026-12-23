import { useRegisterSW } from 'virtual:pwa-register/react';
import { useEffect, useRef, useState } from 'react';
import {
  CONFIRMATION_MS,
  PROGRESS_STEP_MS,
  RELOAD_TIMEOUT_MS,
  saveUpdateMark,
  simulatedProgress,
  takeUpdateMark,
  versionFingerprint,
} from '../lib/updateProgress';
import { UpdateNotice, type UpdatePhase } from '../ui/UpdateNotice';

/** `idle` es «lo que diga el service worker»: oferta si hay versión nueva, nada si no. */
type Phase = 'idle' | Exclude<UpdatePhase, 'hidden' | 'offer'>;

type UpdateRegistrationProps = {
  fingerprint?: () => string;
  reload?: () => void;
};

// APA-A11 (007 tech §5.1). El enganche entre el service worker y UpdateNotice, port
// de `registroDeVersion` de bv-bahia-archers-league. Separado del aviso porque
// importa `virtual:pwa-register/react`, que solo existe dentro de Vite (en tests,
// el doble de vitest.config.ts).
export function UpdateRegistration({
  fingerprint = versionFingerprint,
  reload = () => window.location.reload(),
}: UpdateRegistrationProps) {
  const registration = useRef<ServiceWorkerRegistration>(undefined);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, found) => {
      registration.current = found;
    },
  });
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);

  // En una ref: la recarga se pide desde un intervalo que no tiene que reiniciarse
  // si la función cambia de identidad entre renders.
  const activate = useRef(updateServiceWorker);
  activate.current = updateServiceWorker;
  const currentFingerprint = useRef(fingerprint);
  currentFingerprint.current = fingerprint;

  // ¿Venimos de tocar «Actualizar»? Solo se confirma si cambió la versión. En un
  // efecto y no en el estado inicial: la marca se consume al leerla, y el segundo
  // paso del modo estricto ya no la encuentra y no toca nada.
  useEffect(() => {
    const previous = takeUpdateMark();
    if (previous !== null && previous !== currentFingerprint.current()) setPhase('updated');
  }, []);

  // El navegador busca otra versión solo cuando carga la página. Tocar el ícono con la app
  // en segundo plano la reanuda sin cargar nada: hay que preguntar acá (FE-63).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      // Primera visita, todavía sin service worker al mando: la versión nueva se activaría
      // sin esperar y «Actualizar» no tendría qué activar. La toma la próxima carga.
      if (!navigator.serviceWorker?.controller) return;
      // Sin señal rechaza: se vuelve a preguntar la próxima vez.
      registration.current?.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  useEffect(() => {
    if (phase === 'installing') {
      let elapsed = 0;
      const id = setInterval(() => {
        elapsed += PROGRESS_STEP_MS;
        const value = simulatedProgress(elapsed);
        setProgress(value);
        if (value < 100) return;
        clearInterval(id);
        setPhase('ready');
        saveUpdateMark(currentFingerprint.current());
        // `true`: recarga en cuanto el SW nuevo toma el control.
        void activate.current(true);
      }, PROGRESS_STEP_MS);
      return () => clearInterval(id);
    }
    if (phase === 'ready') {
      const id = setTimeout(() => setPhase('failed'), RELOAD_TIMEOUT_MS);
      return () => clearTimeout(id);
    }
    if (phase === 'updated') {
      const id = setTimeout(() => setPhase('idle'), CONFIRMATION_MS);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [phase]);

  // La oferta no se pospone (FE-48): dura mientras el SW nuevo espere.
  const visible: UpdatePhase = phase !== 'idle' ? phase : needRefresh ? 'offer' : 'hidden';

  return (
    <UpdateNotice
      phase={visible}
      progress={progress}
      // Pedida, no se cancela ni vuelve a la oferta: el progreso arranca siempre en 0.
      onUpdate={() => setPhase('installing')}
      // La marca ya quedó guardada al 100 %: si esta recarga trae la versión
      // nueva, al volver se confirma igual.
      onRetry={reload}
    />
  );
}
