"use client";
import "@livekit/components-styles";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { LiveKitRoom } from "@livekit/components-react";
import { Conference } from "@/components/Conference";
import { usePseudo } from "@/components/usePseudo";
import { trouverLangue } from "@/lib/langues";

type Connexion = { jeton: string; url: string; salon: { titre: string; niveau: string } | null };

export function Salon() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [pseudo, setPseudo] = usePseudo();
  const [connexion, setConnexion] = useState<Connexion | null>(null);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const langue = trouverLangue(id.split("-")[0]);
  const retour = langue ? `/${langue.code}` : "/";

  async function entrer(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur("");
    const rep = await fetch("/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ salon: id, pseudo }),
    });
    const donnees = await rep.json().catch(() => ({}));
    if (rep.ok) setConnexion(donnees);
    else setErreur(donnees.erreur ?? "Impossible de rejoindre ce salon.");
    setEnvoi(false);
  }

  if (connexion) {
    return (
      <div data-lk-theme="default" className="flex h-dvh flex-col">
        <div className="flex items-center justify-between gap-3 bg-[#111] px-4 py-2 text-sm text-white">
          <span className="truncate">
            <strong>{connexion.salon?.titre ?? "Salon"}</strong>
            {langue && <span className="text-white/60"> · {langue.natif} · {connexion.salon?.niveau}</span>}
          </span>
          <button
            className="shrink-0 text-white/70 hover:text-white"
            onClick={() => navigator.clipboard?.writeText(window.location.href)}
          >
            Copier le lien
          </button>
        </div>
        <LiveKitRoom
          className="min-h-0 flex-1"
          serverUrl={connexion.url}
          token={connexion.jeton}
          connect
          audio
          video
          onDisconnected={() => router.push(retour)}
          onError={(e) => setErreur(e.message)}
        >
          <Conference />
        </LiveKitRoom>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-16">
      <Link href={retour} className="text-sm text-doux hover:text-encre">← Retour aux salons</Link>
      <form onSubmit={entrer} className="mt-4 rounded-2xl border border-trait bg-carte p-6">
        <h1 className="font-titres text-2xl font-bold">Prêt à parler ?</h1>
        <p className="mt-2 text-sm text-doux">
          Votre navigateur va demander l&apos;accès au micro et à la caméra. Vous pourrez les couper à tout moment.
        </p>
        <label htmlFor="pseudo" className="mt-5 block text-sm">Votre pseudo</label>
        <input
          id="pseudo"
          className="champ mt-1"
          maxLength={24}
          value={pseudo ?? ""}
          onChange={(e) => setPseudo(e.target.value)}
          autoComplete="off"
          required
          minLength={2}
        />
        <button className="bouton mt-5 w-full" disabled={envoi || (pseudo ?? "").trim().length < 2}>
          {envoi ? "Connexion…" : "Entrer dans le salon"}
        </button>
        {erreur && <p className="mt-3 text-sm text-accent">{erreur}</p>}
      </form>
    </main>
  );
}
