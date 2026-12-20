import Link from "next/link";

export function Entete({ droite }: { droite?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-trait/60 bg-fond/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="font-titres text-2xl font-bold tracking-tight">
          together<span className="text-accent">.</span>
        </Link>
        <div className="flex items-center gap-2">{droite}</div>
      </div>
    </header>
  );
}
