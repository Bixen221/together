"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Modale } from "@/components/Modale";

type EvenementInstallation = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const rien = () => () => {};

function useEstIOS() {
  return useSyncExternalStore(
    rien,
    () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    () => false,
  );
}

function useDejaInstalle() {
  return useSyncExternalStore(
    rien,
    () => window.matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && navigator.standalone === true),
    () => true,
  );
}

/** Bouton « Installer » : invite native sur Android et ordinateur, mode d'emploi sur iPhone. */
export function BoutonInstaller({ className = "" }: { className?: string }) {
  const [invite, setInvite] = useState<EvenementInstallation | null>(null);
  const [aide, setAide] = useState(false);
  const ios = useEstIOS();
  const installe = useDejaInstalle();

  useEffect(() => {
    const surInvite = (e: Event) => {
      e.preventDefault();
      setInvite(e as EvenementInstallation);
    };
    const surInstalle = () => setInvite(null);
    window.addEventListener("beforeinstallprompt", surInvite);
    window.addEventListener("appinstalled", surInstalle);
    return () => {
      window.removeEventListener("beforeinstallprompt", surInvite);
      window.removeEventListener("appinstalled", surInstalle);
    };
  }, []);

  if (installe || (!invite && !ios)) return null;

  async function installer() {
    if (invite) {
      await invite.prompt();
      await invite.userChoice;
      setInvite(null);
    } else {
      setAide(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={installer}
        className={`inline-flex items-center gap-2 rounded-full border border-trait bg-carte px-4 py-2 text-sm font-semibold hover:border-doux ${className}`}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Installer l&apos;app
      </button>
      <Modale ouverte={aide} onFermer={() => setAide(false)} titre="Installer sur iPhone">
        <ol className="list-decimal space-y-3 pl-5 text-base">
          <li>
            Ouvrez ce site dans <strong>Safari</strong>.
          </li>
          <li>
            Touchez le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut).
          </li>
          <li>
            Choisissez <strong>Sur l&apos;écran d&apos;accueil</strong>, puis <strong>Ajouter</strong>.
          </li>
        </ol>
        <p className="mt-4 text-sm text-doux">Together s&apos;ouvrira ensuite comme une vraie application, en plein écran.</p>
      </Modale>
    </>
  );
}

/** Enregistre le service worker, nécessaire pour que le site soit installable. */
export function EnregistrementSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
  }, []);
  return null;
}
