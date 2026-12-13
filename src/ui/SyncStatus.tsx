// OFF-A4. La región de estado queda montada aunque esté vacía: un live region
// que ya existe y cambia de contenido se anuncia; uno que se monta con el texto,
// no siempre (006 plan, decisión 2).
export function SyncStatus({ count }: { count: number }) {
  return (
    <div role="status" className="bv-sync-region">
      {count > 0 && (
        <p className="bv-sync">
          <span className="bv-sync__dot" aria-hidden="true" />
          Cambios sin sincronizar
        </p>
      )}
    </div>
  );
}
