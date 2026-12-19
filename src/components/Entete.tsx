import Link from "next/link";

export function Entete({ droite }: { droite?: React.ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
      <Link href="/" className="font-titres text-2xl font-bold tracking-tight">
        together<span className="text-accent">.</span>
      </Link>
      {droite}
    </header>
  );
}
