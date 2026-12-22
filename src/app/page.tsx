"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Entete } from "@/components/Entete";
import { BoutonInstaller } from "@/components/Installer";
import { PastilleLangue } from "@/components/Langues";
import { ModaleCreation } from "@/components/ModaleCreation";
import { ModaleRejoindre } from "@/components/ModaleRejoindre";
import { LANGUES, trouverLangue, type SalonPublic } from "@/lib/langues";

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
        <span className="rounded-full bg-voile px-2.5 py-0.5 text-xs font-medium text-doux">{salon.niveau}</span>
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
            complet ? "bg-voile text-doux" : "bg-accent text-white group-hover:bg-accent-fonce"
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

  // Rafraîchit la liste toutes les 10 s, seulement quand l'onglet est visible,
  // et tout de suite quand on y revient : beaucoup moins d'appels au serveur.
  useEffect(() => {
    let minuterie: ReturnType<typeof setInterval> | undefined;
    const demarrer = () => {
      clearInterval(minuterie);
      if (document.hidden) return;
      charger();
      minuterie = setInterval(charger, 10000);
    };
    const premier = setTimeout(demarrer, 0);
    document.addEventListener("visibilitychange", demarrer);
    return () => {
      clearTimeout(premier);
      clearInterval(minuterie);
      document.removeEventListener("visibilitychange", demarrer);
    };
  }, [charger]);

  const visibles = (salons ?? []).filter((s) => !filtre || s.langues.includes(filtre));
  const compte = (code: string) => (salons ?? []).filter((s) => s.langues.includes(code)).length;
  const langueFiltre = filtre ? trouverLangue(filtre) : undefined;
  const listeRef = useRef<HTMLElement>(null);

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
        <section className="pb-5 pt-5 sm:pb-8 sm:pt-10">
          <h1 className="font-titres text-3xl font-bold leading-tight sm:text-5xl">
            Parlez une langue, <span className="text-accent">pour de vrai.</span>
          </h1>
          <p className="mt-2 max-w-xl text-base text-doux sm:text-lg">
            Choisissez une langue, rejoignez un salon et pratiquez en appel de groupe. Pas de compte : un pseudo suffit.
          </p>
          <div className="mt-4 sm:hidden"><BoutonInstaller /></div>
        </section>

        <section aria-labelledby="titre-langues">
          <h2 id="titre-langues" className="text-sm font-semibold uppercase tracking-wide text-doux">
            Choisissez une langue
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {LANGUES.map((l) => {
              const n = compte(l.code);
              const actif = filtre === l.code;
              return (
                <li key={l.code}>
                  <button
                    type="button"
                    onClick={() => {
                      setFiltre(actif ? null : l.code);
                      if (!actif) setTimeout(() => listeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
                    }}
                    aria-pressed={actif}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition sm:p-4 ${
                      actif ? "border-transparent text-white shadow-lg" : "border-trait bg-carte hover:-translate-y-0.5 hover:shadow-md"
                    }`}
                    style={actif ? { background: l.couleur } : undefined}
                  >
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold uppercase text-white sm:size-11"
                      style={{ background: actif ? "rgb(255 255 255 / 0.2)" : l.couleur }}
                    >
                      {l.code}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {l.natif}
                      {n > 0 && <span className={`ml-1.5 ${actif ? "text-white/80" : "text-accent"}`}>({n})</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section ref={listeRef} className="mt-8 scroll-mt-20" aria-live="polite">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-titres text-2xl font-bold">
              {langueFiltre ? `Salons en ${langueFiltre.nom.toLowerCase()}` : "Tous les salons"}
              {salons !== null && <span className="ml-2 text-base font-normal text-doux">{visibles.length}</span>}
            </h2>
            {filtre && (
              <button type="button" onClick={() => setFiltre(null)} className="text-sm font-semibold text-accent">
                Toutes les langues
              </button>
            )}
          </div>
          {erreur && <p className="rounded-xl bg-carte p-4 text-erreur">{erreur}</p>}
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
