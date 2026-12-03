import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-[var(--line)] bg-white/70 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-baseline gap-3">
          <span className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--teal)]">
            UCM
          </span>
          <span className="hidden text-sm text-[var(--muted)] sm:inline">
            Update Compliance Manager
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--ink)]">
            Dashboard
          </Link>
        </nav>
      </div>
    </header>
  );
}
