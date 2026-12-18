export default function Loader({ fullScreen = false, label = 'Loading...' }) {
  const spinner = (
    <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      <span className="text-sm">{label}</span>
    </div>
  );
  if (fullScreen) return <div className="flex min-h-screen items-center justify-center">{spinner}</div>;
  return <div className="flex justify-center py-12">{spinner}</div>;
}
