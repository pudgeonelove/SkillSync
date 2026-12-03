export default function LoadingAuth() {
  return (
    <main aria-busy="true" aria-label="Загрузка авторизации" className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <div aria-hidden="true" className="hacker-grid pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="relative z-10 w-full max-w-[460px]">
        <div className="skeleton-shimmer mx-auto mb-8 h-11 w-40 rounded-xl" />
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[inset_0_1px_0_var(--surface-glint)] sm:p-8">
          <div className="skeleton-shimmer h-8 w-52 max-w-full rounded-lg" />
          <div className="skeleton-shimmer mt-7 h-12 rounded-xl" />
          <div className="skeleton-shimmer mt-6 h-11 rounded-xl" />
          <div className="skeleton-shimmer mt-5 h-11 rounded-xl" />
          <div className="skeleton-shimmer mt-6 h-11 rounded-xl" />
        </div>
      </div>
    </main>
  );
}
