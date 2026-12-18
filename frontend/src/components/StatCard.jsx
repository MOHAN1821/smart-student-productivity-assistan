export default function StatCard({ icon: Icon, label, value, accent = 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-500', hint }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`rounded-xl p-3 ${accent}`}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
        {hint && <p className="truncate text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}
