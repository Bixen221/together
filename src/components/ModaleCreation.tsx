"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modale } from "@/components/Modale";
import { ChampPseudo } from "@/components/ChampPseudo";
import { pseudoFinal, usePseudo } from "@/components/usePseudo";
import { LANGUES, LANGUES_MAX, NIVEAUX, PLACES_MAX, PLACES_MIN } from "@/lib/langues";

export function ModaleCreation({ ouverte, onFermer, langueParDefaut }: { ouverte: boolean; onFermer: () => void; langueParDefaut?: string }) {
  const router = useRouter();
  const [pseudo] = usePseudo();
  const [titre, setTitre] = useState("");
  const [langues, setLangues] = useState<string[]>(langueParDefaut ? [langueParDefaut] : []);
  const [niveau, setNiveau] = useState<string>(NIVEAUX[0]);
  const [places, setPlaces] = useState(6);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  // Seuls la langue et le nombre de places sont obligatoires.
  const valide = langues.length >= 1 && places >= PLACES_MIN;

  function basculerLangue(code: string) {
    setLangues((actuelles) =>
      actuelles.includes(code)
        ? actuelles.filter((c) => c !== code)
        : actuelles.length >= LANGUES_MAX
          ? [actuelles[1], code]
          : [...actuelles, code],
    );
  }

  async function creer(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur("");
    const rep = await fetch("/api/salons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titre, langues, niveau, places, pseudo: pseudoFinal(pseudo) }),
    });
    const donnees = await rep.json().catch(() => ({}));
    if (rep.ok) {
      localStorage.setItem(`together:cle:${donnees.id}`, donnees.cle);
      sessionStorage.setItem(`together:auto:${donnees.id}`, "1");
      onFermer();
      router.push(`/salon/${donnees.id}`);
    } else {
      setErreur(donnees.erreur ?? "Impossible de créer le salon.");
      setEnvoi(false);
    }
  }

  return (
    <Modale ouverte={ouverte} onFermer={onFermer} titre="Créer un salon">
      <form onSubmit={creer} className="space-y-5">
        <ChampPseudo id="pseudo-creation" />

        <div>
          <label htmlFor="titre" className="text-sm font-semibold">
            Sujet de la discussion <span className="font-normal text-doux">(facultatif)</span>
          </label>
          <input
            id="titre"
            className="champ mt-1.5"
            placeholder="Ex. Discussion libre, cinéma, voyage…"
            maxLength={60}
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
          />
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">
            Langue du salon <span className="text-accent">*</span>{" "}
            <span className="font-normal text-doux">(1 ou 2 maximum)</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {LANGUES.map((l) => {
              const choisie = langues.includes(l.code);
              return (
                <button
                  type="button"
                  key={l.code}
                  onClick={() => basculerLangue(l.code)}
                  aria-pressed={choisie}
                  className={`rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                    choisie ? "border-transparent text-white" : "border-trait bg-carte hover:border-doux"
                  }`}
                  style={choisie ? { background: l.couleur } : undefined}
                >
                  {l.natif}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Niveau de maîtrise</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {NIVEAUX.map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setNiveau(n)}
                aria-pressed={niveau === n}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  niveau === n ? "border-encre bg-encre text-white" : "border-trait bg-carte hover:border-doux"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <span className="text-sm font-semibold">
            Nombre de places <span className="text-accent">*</span>
          </span>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              className="grid size-12 place-items-center rounded-xl border border-trait text-2xl disabled:opacity-40"
              onClick={() => setPlaces((p) => Math.max(PLACES_MIN, p - 1))}
              disabled={places <= PLACES_MIN}
              aria-label="Une place de moins"
            >
              −
            </button>
            <span className="w-24 text-center text-lg font-semibold tabular-nums" aria-live="polite">
              {places} places
            </span>
            <button
              type="button"
              className="grid size-12 place-items-center rounded-xl border border-trait text-2xl disabled:opacity-40"
              onClick={() => setPlaces((p) => Math.min(PLACES_MAX, p + 1))}
              disabled={places >= PLACES_MAX}
              aria-label="Une place de plus"
            >
              +
            </button>
          </div>
        </div>

        <p className="rounded-xl bg-fond p-3 text-sm text-doux">
          Vous serez le propriétaire du salon : chaque personne qui veut entrer attend votre accord.
        </p>

        <button className="bouton w-full" disabled={!valide || envoi}>
          {envoi ? "Création…" : langues.length === 0 ? "Choisissez une langue" : "Créer et entrer"}
        </button>
        {erreur && <p className="text-sm text-accent">{erreur}</p>}
      </form>
    </Modale>
  );
}
