import type { AppError } from '../domain/errors';
import { Alert } from './Alert';
import { Button } from './Button';

type SyncErrorBannerProps = { error: AppError | null; onDismiss: () => void };

// OFF-A5. role="alert" lo anuncia; el foco se queda donde estaba (006 plan, decisión 4).
export function SyncErrorBanner({ error, onDismiss }: SyncErrorBannerProps) {
  if (!error) return null;
  return (
    <Alert announce>
      <p className="bv-sync-error__text">{error.message}</p>
      <Button onClick={onDismiss}>Entendido</Button>
    </Alert>
  );
}
