export function Progress({ valor, max, rotulo, className = "" }: { valor: number; max: number; rotulo: string; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (valor / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(valor, max)} className={`h-4 border bg-surface ${className}`}>
      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
  );
}
