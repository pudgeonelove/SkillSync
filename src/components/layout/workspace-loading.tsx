export function WorkspaceLoading({ title }: { title: string }) {
  return (
    <div className="min-h-screen bg-background">
      <header aria-hidden="true" className="workspace-topbar sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-lg sm:px-6">
        <div className="skeleton-shimmer h-8 w-32 rounded-lg" />
        <div className="flex items-center gap-2"><div className="skeleton-shimmer size-9 rounded-lg" /><div className="skeleton-shimmer hidden h-9 w-28 rounded-lg sm:block" /><div className="skeleton-shimmer size-9 rounded-lg" /></div>
      </header>
      <aside aria-hidden="true" className="fixed bottom-0 left-0 top-14 z-30 hidden w-[var(--sidebar-width)] flex-col gap-2 border-r border-border bg-surface-sunken px-4 pt-6 lg:flex">
        {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton-shimmer h-11 rounded-xl" />)}
      </aside>
      <main aria-busy="true" aria-label={`Загрузка: ${title}`} className="mx-auto min-h-[calc(100vh-56px)] max-w-6xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-10 lg:pb-14">
        <div aria-hidden="true">
          <div className="skeleton-shimmer h-4 w-32 rounded" />
          <div className="skeleton-shimmer mt-3 h-9 w-72 max-w-full rounded-lg" />
          <div className="skeleton-shimmer mt-3 h-4 w-96 max-w-full rounded" />
          <div className="skeleton-shimmer mt-8 h-14 rounded-2xl border border-border" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="skeleton-shimmer h-52 rounded-2xl border border-border" /><div className="skeleton-shimmer h-52 rounded-2xl border border-border" /></div>
        </div>
      </main>
      <nav aria-hidden="true" className="mobile-navigation fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-2 border-t border-border bg-background/95 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 lg:hidden">
        {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton-shimmer h-12 rounded-xl" />)}
      </nav>
    </div>
  );
}
