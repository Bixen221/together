"use client";
import Link from "next/link";
import { Entete } from "@/components/Entete";
import { usePseudo } from "@/components/usePseudo";
import { LANGUES } from "@/lib/langues";

export default function Accueil() {
  const [pseudo, setPseudo] = usePseudo();
  const pret = (pseudo ?? "").trim().length >= 2;

  return (
    <>
      <Entete />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16">
        <section className="py-10 sm:py-16">
          <h1 className="font-titres text-4xl font-bold leading-tight sm:text-6xl">
            Parlez une langue,
            <br />
            <span className="text-accent">pour de vrai.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-doux">
            Choisissez une langue, rejoignez un salon et pratiquez en appel de groupe, jusqu&apos;à 10 personnes. Pas de compte, pas
            d&apos;e-mail : un pseudo suffit.
          </p>
        </section>

        <section className="rounded-2xl border border-trait bg-carte p-5 sm:p-6">
          <label htmlFor="pseudo" className="text-sm font-semibold">
            1. Votre pseudo
          </label>
          <input
            id="pseudo"
            className="champ mt-2 max-w-sm"
            placeholder="Ex. Awa, Tom, Lina…"
            maxLength={24}
            value={pseudo ?? ""}
            onChange={(e) => setPseudo(e.target.value)}
            autoComplete="off"
          />
        </section>

        <section className="mt-8">
          <h2 className="text-sm font-semibold">2. La langue que vous voulez pratiquer</h2>
          {!pret && <p className="mt-1 text-sm text-doux">Entrez d&apos;abord un pseudo d&apos;au moins 2 caractères.</p>}
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {LANGUES.map((l) => (
              <li key={l.code}>
                <Link
                  href={pret ? `/${l.code}` : "#pseudo"}
                  aria-disabled={!pret}
                  className={`group flex items-center gap-3 rounded-2xl border border-trait bg-carte p-4 transition ${
                    pret ? "hover:-translate-y-0.5 hover:shadow-md" : "opacity-50"
                  }`}
                >
                  <span
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-sm font-bold uppercase text-white"
                    style={{ background: l.couleur }}
                  >
                    {l.code}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{l.natif}</span>
                    <span className="block truncate text-sm text-doux">{l.nom}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
