"use client";
import { useCallback, useEffect, useState } from "react";
import { Entete } from "@/components/Entete";
import { BoutonInstaller } from "@/components/Installer";
import { PastilleLangue } from "@/components/Langues";
import { ModaleCreation } from "@/components/ModaleCreation";
import { ModaleRejoindre } from "@/components/ModaleRejoindre";
import { LANGUES, type SalonPublic } from "@/lib/langues";

function IconePlus() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  );
}

function CarteSalon({ salon, onChoisir }: { salon: SalonPublic; onChoisir: () => void }) {
  const complet = salon.presents >= salon.places;
  const contenu = (
    <>
      <div className="flex flex-wrap gap-1.5">
        {salon.langues.map((c) => (
          <PastilleLangue key={c} code={c} />
        ))}
        <span className="rounded-full bg-fond px-2.5 py-0.5 text-xs font-medium text-doux">{salon.niveau}</span>
      </div>
      <h3 className="mt-3 line-clamp-2 text-lg font-semibold leading-snug">{salon.titre}</h3>
      <p className="mt-1 text-sm text-doux">Animé par {salon.creePar}</p>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-0.5" aria-hidden>
            {Array.from({ length: salon.places }, (_, i) => (
              <span key={i} className={`h-2 w-2 rounded-full ${i < salon.presents ? "bg-accent" : "bg-trait"}`} />
            ))}
          </div>
          <span className="text-sm tabular-nums text-doux">
            {salon.presents}/{salon.places}
          </span>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${
            complet ? "bg-fond text-doux" : "bg-accent text-white group-hover:bg-accent-fonce"
          }`}
        >
          {complet ? "Complet" : "Rejoindre"}
        </span>
      </div>
    </>
  );
  const classes = "group block h-full rounded-2xl border border-trait bg-carte p-4 transition sm:p-5";
  return complet ? (
    <div className={`${classes} opacity-60`} aria-disabled>
      {contenu}
    </div>
  ) : (
    <button
      type="button"
      onClick={onChoisir}
      className={`${classes} w-full text-left hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99]`}
    >
      {contenu}
    </button>
  );
}

export default function Accueil() {
  const [salons, setSalons] = useState<SalonPublic[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [filtre, setFiltre] = useState<string | null>(null);
  const [creation, setCreation] = useState(false);
  const [choisi, setChoisi] = useState<SalonPublic | null>(null);

  const charger = useCallback(async () => {
    const rep = await fetch("/api/salons", { cache: "no-store" }).catch(() => null);
    const donnees = rep ? await rep.json().catch(() => ({})) : {};
    if (rep?.ok) {
      setSalons(donnees.salons);
      setErreur("");
    } else {
      setErreur(donnees.erreur ?? "Impossible de charger les salons.");
    }
  }, []);

  useEffect(() => {
    const premier = setTimeout(charger, 0);
    const minuterie = setInterval(charger, 5000);
    return () => {
      clearTimeout(premier);
      clearInterval(minuterie);
    };
  }, [charger]);

  const visibles = (salons ?? []).filter((s) => !filtre || s.langues.includes(filtre));
  const compte = (code: string) => (salons ?? []).filter((s) => s.langues.includes(code)).length;

  return (
    <>
      <Entete
        droite={
          <>
            <span className="hidden sm:block"><BoutonInstaller /></span>
            <button type="button" onClick={() => setCreation(true)} className="bouton hidden py-2 sm:inline-flex">
              <IconePlus /> Créer un salon
            </button>
          </>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 sm:px-6 sm:pb-16">
        <section className="pb-5 pt-6 sm:pb-8 sm:pt-12">
          <h1 className="font-titres text-3xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Parlez une langue, <span className="text-accent">pour de vrai.</span>
          </h1>
          <p className="mt-3 max-w-xl text-base text-doux sm:text-lg">
            Rejoignez un salon d&apos;un simple clic et pratiquez en appel de groupe. Pas de compte : un pseudo suffit.
          </p>
          <div className="mt-4 sm:hidden"><BoutonInstaller /></div>
        </section>

        <div className="sticky top-[calc(57px+env(safe-area-inset-top))] z-10 -mx-4 bg-fond/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
          <div className="sans-barre -mx-1 flex gap-2 overflow-x-auto px-1 py-1" role="toolbar" aria-label="Filtrer par langue">
            <button
              type="button"
              onClick={() => setFiltre(null)}
              aria-pressed={filtre === null}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                filtre === null ? "bg-encre text-white" : "border border-trait bg-carte"
              }`}
            >
              Toutes <span className="opacity-60">{salons?.length ?? ""}</span>
            </button>
            {LANGUES.map((l) => {
              const actif = filtre === l.code;
              return (
                <button
                  type="button"
                  key={l.code}
                  onClick={() => setFiltre(actif ? null : l.code)}
                  aria-pressed={actif}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    actif ? "text-white" : "border border-trait bg-carte"
                  }`}
                  style={actif ? { background: l.couleur } : undefined}
                >
                  {l.natif} {compte(l.code) > 0 && <span className="opacity-60">{compte(l.code)}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <section className="mt-4" aria-live="polite">
          {erreur && <p className="rounded-xl bg-carte p-4 text-accent">{erreur}</p>}
          {salons === null && !erreur && (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <li key={i} className="h-44 animate-pulse rounded-2xl bg-trait/50" />
              ))}
            </ul>
          )}
          {salons !== null && visibles.length === 0 && (
            <div className="rounded-2xl border border-dashed border-trait p-8 text-center sm:p-12">
              <p className="text-lg font-semibold">Aucun salon ouvert{filtre ? " dans cette langue" : ""} pour l&apos;instant.</p>
              <p className="mt-1 text-doux">Lancez la conversation, d&apos;autres vous rejoindront.</p>
              <button type="button" onClick={() => setCreation(true)} className="bouton mt-5">
                <IconePlus /> Créer le premier salon
              </button>
            </div>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {visibles.map((s) => (
              <li key={s.id}>
                <CarteSalon salon={s} onChoisir={() => setChoisi(s)} />
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* Bouton flottant sur mobile, à portée de pouce. */}
      <button
        type="button"
        onClick={() => setCreation(true)}
        className="bouton fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 z-20 py-4 text-base shadow-xl sm:hidden"
      >
        <IconePlus /> Créer un salon
      </button>

      <ModaleRejoindre salon={choisi} onFermer={() => setChoisi(null)} />

      {creation && (
        <ModaleCreation ouverte={creation} onFermer={() => setCreation(false)} langueParDefaut={filtre ?? undefined} />
      )}
    </>
  );
}
