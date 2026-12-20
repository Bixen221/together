"use client";
import "@livekit/components-styles";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DisconnectReason, RoomEvent } from "livekit-client";
import {
  LiveKitRoom,
  useLocalParticipant,
  useLocalParticipantPermissions,
  useRemoteParticipants,
} from "@livekit/components-react";
import { Conference } from "@/components/Conference";
import { PastilleLangue } from "@/components/Langues";
import { ChampPseudo } from "@/components/ChampPseudo";
import { pseudoFinal, usePseudo } from "@/components/usePseudo";

type InfosSalon = { titre: string; langues: string[]; niveau: string; places: number; creePar: string };
type Connexion = { cle: string; jeton: string; url: string; statut: "admis" | "attente"; proprio: boolean; salon: InfosSalon };

/** Liste des personnes qui attendent, visible seulement par le propriétaire. */
function DemandesEntree({ salon, cle }: { salon: string; cle: string }) {
  const participants = useRemoteParticipants({
    updateOnlyOn: [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.ParticipantAttributesChanged,
    ],
  });
  const enAttente = participants.filter((p) => p.attributes.statut === "attente");
  const [enCours, setEnCours] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");

  async function decider(identite: string, decision: "accepter" | "refuser") {
    setEnCours(identite);
    setErreur("");
    const rep = await fetch("/api/admission", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ salon, identite, decision, cle }),
    });
    if (!rep.ok) setErreur((await rep.json().catch(() => ({}))).erreur ?? "Action impossible.");
    setEnCours(null);
  }

  if (enAttente.length === 0) return null;
  return (
    <div className="absolute inset-x-2 top-2 z-30 mx-auto max-w-md space-y-2 sm:right-4 sm:left-auto sm:top-4 sm:w-96" role="alert">
      {enAttente.map((p) => (
        <div key={p.identity} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-encre shadow-2xl">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent font-bold uppercase text-white">
            {(p.name ?? "?").slice(0, 1)}
          </span>
          <p className="min-w-0 flex-1 text-sm leading-tight">
            <strong className="block truncate">{p.name}</strong>
            veut entrer
          </p>
          <button
            className="rounded-xl px-3 py-2 text-sm font-semibold text-doux hover:bg-fond disabled:opacity-50"
            disabled={enCours === p.identity}
            onClick={() => decider(p.identity, "refuser")}
          >
            Refuser
          </button>
          <button
            className="rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-white hover:bg-accent-fonce disabled:opacity-50"
            disabled={enCours === p.identity}
            onClick={() => decider(p.identity, "accepter")}
          >
            Accepter
          </button>
        </div>
      ))}
      {erreur && <p className="rounded-xl bg-white p-2 text-center text-sm text-accent shadow">{erreur}</p>}
    </div>
  );
}

/** Salle d'attente tant que le propriétaire n'a pas accepté, puis l'appel. */
function Interieur({ connexion, salon, cle, onQuitter }: { connexion: Connexion; salon: string; cle: string; onQuitter: () => void }) {
  const permissions = useLocalParticipantPermissions();
  const { localParticipant } = useLocalParticipant();
  const admis = !!permissions?.canSubscribe;
  const etaitEnAttente = useRef(connexion.statut === "attente");

  // Une fois accepté, on allume le micro et la caméra, comme à une entrée directe.
  useEffect(() => {
    if (admis && etaitEnAttente.current) {
      etaitEnAttente.current = false;
      localParticipant.setMicrophoneEnabled(true).catch(() => undefined);
      localParticipant.setCameraEnabled(true).catch(() => undefined);
    }
  }, [admis, localParticipant]);

  if (!admis) {
    return (
      <div className="grid h-full place-items-center bg-[#111] p-6 text-center text-white">
        <div className="max-w-sm">
          <div className="mx-auto mb-6 flex justify-center gap-2" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-3 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
          <h2 className="font-titres text-2xl font-bold">Demande envoyée</h2>
          <p className="mt-2 text-white/70">
            {connexion.salon.creePar} doit accepter votre entrée dans « {connexion.salon.titre} ». Restez sur cette page.
          </p>
          <button onClick={onQuitter} className="mt-6 rounded-xl border border-white/20 px-5 py-3 font-semibold hover:bg-white/10">
            Annuler
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full">
      {connexion.proprio && <DemandesEntree salon={salon} cle={cle} />}
      <Conference />
    </div>
  );
}

export function Salon() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [pseudo] = usePseudo();
  const [connexion, setConnexion] = useState<Connexion | null>(null);
  const [erreur, setErreur] = useState("");
  const [refuse, setRefuse] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [copie, setCopie] = useState(false);

  async function entrer(e?: React.FormEvent) {
    e?.preventDefault();
    setEnvoi(true);
    setErreur("");
    setRefuse(false);
    const cle = localStorage.getItem(`together:cle:${id}`) ?? "";
    const rep = await fetch("/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ salon: id, pseudo: pseudoFinal(pseudo), cle: cle || undefined }),
    });
    const donnees = await rep.json().catch(() => ({}));
    if (rep.ok) setConnexion({ ...donnees, cle });
    else setErreur(donnees.erreur ?? "Impossible de rejoindre ce salon.");
    setEnvoi(false);
  }

  function surDeconnexion(raison?: DisconnectReason) {
    if (raison === DisconnectReason.PARTICIPANT_REMOVED && connexion?.statut === "attente") {
      setConnexion(null);
      setRefuse(true);
      return;
    }
    router.push("/");
  }

  async function copierLien() {
    await navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
    setCopie(true);
    setTimeout(() => setCopie(false), 2000);
  }

  // Arrivée depuis une pop-up (création ou « Rejoindre ») : on entre sans repasser par le formulaire.
  const entrerRef = useRef(entrer);
  useEffect(() => {
    entrerRef.current = entrer;
  });
  useEffect(() => {
    const cleAuto = `together:auto:${id}`;
    if (sessionStorage.getItem(cleAuto) !== "1") return;
    const t = setTimeout(() => {
      sessionStorage.removeItem(cleAuto);
      entrerRef.current();
    }, 0);
    return () => clearTimeout(t);
  }, [id]);

  if (connexion) {
    const s = connexion.salon;
    return (
      <div data-lk-theme="default" className="flex h-dvh flex-col bg-[#111] pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center gap-2 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-sm text-white sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <strong className="truncate">{s.titre}</strong>
            <span className="hidden shrink-0 gap-1 sm:flex">
              {s.langues.map((c) => (
                <PastilleLangue key={c} code={c} />
              ))}
            </span>
            <span className="hidden shrink-0 text-white/60 md:inline">{s.niveau}</span>
          </div>
          <button className="shrink-0 rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white" onClick={copierLien}>
            {copie ? "Lien copié ✓" : "Inviter"}
          </button>
        </div>
        <LiveKitRoom
          className="min-h-0 flex-1"
          serverUrl={connexion.url}
          token={connexion.jeton}
          connect
          audio={connexion.statut === "admis"}
          video={connexion.statut === "admis"}
          onDisconnected={surDeconnexion}
          onError={(e) => setErreur(e.message)}
        >
          <Interieur connexion={connexion} salon={id} cle={connexion.cle} onQuitter={() => router.push("/")} />
        </LiveKitRoom>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <Link href="/" className="text-sm text-doux hover:text-encre">← Tous les salons</Link>
      <form onSubmit={entrer} className="mt-4 rounded-3xl border border-trait bg-carte p-5 sm:p-6">
        {refuse ? (
          <>
            <h1 className="font-titres text-2xl font-bold">Demande refusée</h1>
            <p className="mt-2 text-doux">Le propriétaire n&apos;a pas accepté votre entrée dans ce salon. D&apos;autres salons vous attendent.</p>
            <Link href="/" className="bouton mt-5 w-full">Voir les autres salons</Link>
          </>
        ) : (
          <>
            <h1 className="font-titres text-2xl font-bold">Prêt à parler ?</h1>
            <p className="mt-2 text-sm text-doux">
              Votre navigateur va demander l&apos;accès au micro et à la caméra. Vous pourrez les couper à tout moment.
            </p>
            <div className="mt-5">
              <ChampPseudo id="pseudo" />
            </div>
            <button className="bouton mt-5 w-full py-4" disabled={envoi}>
              {envoi ? "Connexion…" : "Entrer dans le salon"}
            </button>
            {erreur && <p className="mt-3 text-sm text-accent">{erreur}</p>}
          </>
        )}
      </form>
    </main>
  );
}
