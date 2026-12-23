"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modale } from "@/components/Modale";
import { ChampPseudo } from "@/components/ChampPseudo";
import { ListeLangues } from "@/components/ListeLangues";
import { pseudoFinal } from "@/components/usePseudo";
import { NIVEAUX, PLACES_MAX, PLACES_MIN } from "@/lib/langues";

export function ModaleCreation({ ouverte, onFermer, langueParDefaut }: { ouverte: boolean; onFermer: () => void; langueParDefaut?: string }) {
  const router = useRouter();
  // Toujours vide à l'ouverture, même si un pseudo a déjà servi dans ce navigateur.
  const [pseudo, setPseudo] = useState("");
  const [titre, setTitre] = useState("");
  const [langues, setLangues] = useState<string[]>(langueParDefaut ? [langueParDefaut] : []);
  const [niveau, setNiveau] = useState<string>(NIVEAUX[0]);
  const [places, setPlaces] = useState(PLACES_MIN);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  // Seuls la langue et le nombre de places sont obligatoires.
  const valide = langues.length >= 1 && places >= PLACES_MIN;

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
        <ChampPseudo id="pseudo-creation" valeur={pseudo} onChange={setPseudo} />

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

        <ListeLangues choisies={langues} onChange={setLangues} />

        <div>
          <label htmlFor="niveau" className="text-sm font-semibold">Niveau de maîtrise</label>
          <select id="niveau" className="champ mt-1.5" value={niveau} onChange={(e) => setNiveau(e.target.value)}>
            {NIVEAUX.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="places" className="text-sm font-semibold">
            Nombre de personnes <span className="text-accent">*</span>
          </label>
          <select id="places" className="champ mt-1.5" value={places} onChange={(e) => setPlaces(Number(e.target.value))}>
            {Array.from({ length: PLACES_MAX - PLACES_MIN + 1 }, (_, i) => PLACES_MIN + i).map((n) => (
              <option key={n} value={n}>
                {n} personnes
              </option>
            ))}
          </select>
        </div>

        <p className="rounded-xl bg-voile p-3 text-sm text-doux">
          Vous serez le propriétaire du salon : chaque personne qui veut entrer attend votre accord, et le salon ferme quand vous le quittez.
        </p>

        <button className="bouton w-full" disabled={!valide || envoi}>
          {envoi ? "Création…" : langues.length === 0 ? "Choisissez une langue" : "Créer et entrer"}
        </button>
        {erreur && <p className="text-sm text-erreur">{erreur}</p>}
      </form>
    </Modale>
  );
}
