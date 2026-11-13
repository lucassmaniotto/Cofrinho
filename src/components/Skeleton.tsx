export default function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Carregando" className="animate-fade-in space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-2xl bg-slate-200" style={{ animationDelay: `${i * 100}ms` }} />
      ))}
    </div>
  )
}
