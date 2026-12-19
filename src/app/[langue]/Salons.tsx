"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Entete } from "@/components/Entete";
import { usePseudo } from "@/components/usePseudo";
import { NIVEAUX, trouverLangue } from "@/lib/langues";

type Salon = { id: string; titre: string; niveau: string; creePar: string; participants: number; max: number };

export function Salons() {
  const { langue: code } = useParams<{ langue: string }>();
  const langue = trouverLangue(code);
  const router = useRouter();
  const [pseudo] = usePseudo();
  const [salons, setSalons] = useState<Salon[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [titre, setTitre] = useState("");
  const [niveau, setNiveau] = useState<string>(NIVEAUX[0]);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const rep = await fetch(`/api/salons?langue=${code}`, { cache: "no-store" });
    const donnees = await rep.json().catch(() => ({}));
    if (rep.ok) {
      setSalons(donnees.salons);
      setErreur("");
    } else {
      setErreur(donnees.erreur ?? "Impossible de charger les salons.");
    }
  }, [code]);

  useEffect(() => {
    if (!langue) return;
    const premier = setTimeout(charger, 0);
    const minuterie = setInterval(charger, 5000);
    return () => {
      clearTimeout(premier);
      clearInterval(minuterie);
    };
  }, [charger, langue]);

  // Sans pseudo, retour à l'accueil pour en choisir un.
  useEffect(() => {
    if (pseudo !== null && pseudo.trim().length < 2) router.replace("/");
  }, [pseudo, router]);

  async function creer(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur("");
    const rep = await fetch("/api/salons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ langue: code, titre, niveau, pseudo }),
    });
    const donnees = await rep.json().catch(() => ({}));
    if (rep.ok) {
      router.push(`/salon/${donnees.id}`);
    } else {
      setErreur(donnees.erreur ?? "Impossible de créer le salon.");
      setEnvoi(false);
    }
  }

  if (!langue) {
    return (
      <>
        <Entete />
        <main className="mx-auto w-full max-w-5xl px-5">
          <p>Cette langue n&apos;existe pas. <Link href="/" className="text-accent underline">Retour à l&apos;accueil</Link></p>
        </main>
      </>
    );
  }

  return (
    <>
      <Entete droite={<span className="text-sm text-doux">Vous êtes <strong className="text-encre">{pseudo}</strong></span>} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16">
        <Link href="/" className="text-sm text-doux hover:text-encre">← Changer de langue</Link>
        <div className="mt-4 flex items-center gap-4">
          <span
            className="grid size-14 place-items-center rounded-2xl text-lg font-bold uppercase text-white"
            style={{ background: langue.couleur }}
          >
            {langue.code}
          </span>
          <div>
            <h1 className="font-titres text-3xl font-bold sm:text-4xl">{langue.natif}</h1>
            <p className="text-doux">Salons de pratique en {langue.nom.toLowerCase()}</p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <section>
            <h2 className="font-semibold">Salons ouverts</h2>
            {salons === null && !erreur && <p className="mt-4 text-doux">Chargement…</p>}
            {salons?.length === 0 && (
              <div className="mt-4 rounded-2xl border border-dashed border-trait p-8 text-center text-doux">
                Aucun salon pour l&apos;instant. Créez le premier !
              </div>
            )}
            <ul className="mt-4 space-y-3">
              {salons?.map((s) => {
                const complet = s.participants >= s.max;
                return (
                  <li key={s.id} className="flex items-center gap-4 rounded-2xl border border-trait bg-carte p-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{s.titre}</p>
                      <p className="text-sm text-doux">
                        {s.niveau} · créé par {s.creePar}
                      </p>
                    </div>
                    <span className={`text-sm tabular-nums ${complet ? "text-accent" : "text-doux"}`}>
                      {s.participants}/{s.max}
                    </span>
                    {complet ? (
                      <span className="rounded-xl bg-fond px-4 py-2 text-sm font-semibold text-doux">Complet</span>
                    ) : (
                      <Link href={`/salon/${s.id}`} className="bouton px-4 py-2 text-sm">Rejoindre</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <aside>
            <form onSubmit={creer} className="rounded-2xl border border-trait bg-carte p-5 lg:sticky lg:top-5">
              <h2 className="font-semibold">Créer un salon</h2>
              <label className="mt-4 block text-sm" htmlFor="titre">Sujet</label>
              <input
                id="titre"
                className="champ mt-1"
                placeholder="Ex. Discussion libre, cinéma, voyage…"
                maxLength={60}
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                required
                minLength={3}
              />
              <label className="mt-4 block text-sm" htmlFor="niveau">Niveau</label>
              <select id="niveau" className="champ mt-1" value={niveau} onChange={(e) => setNiveau(e.target.value)}>
                {NIVEAUX.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <button className="bouton mt-5 w-full" disabled={envoi || titre.trim().length < 3}>
                {envoi ? "Création…" : "Créer et entrer"}
              </button>
              {erreur && <p className="mt-3 text-sm text-accent">{erreur}</p>}
            </form>
          </aside>
        </div>
      </main>
    </>
  );
}
