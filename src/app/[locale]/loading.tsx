export default function LocaleLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-eleven-obsidian p-6">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <div className="h-12 w-48 animate-pulse rounded-lg bg-eleven-teal/30" />
        <div className="h-64 w-full animate-pulse rounded-2xl bg-eleven-teal/20" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-xl bg-eleven-teal/20"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
