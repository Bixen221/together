"use client";
import { useCallback, useSyncExternalStore } from "react";

const CLE = "together:pseudo";
const abonnes = new Set<() => void>();

function sAbonner(rappel: () => void) {
  abonnes.add(rappel);
  window.addEventListener("storage", rappel);
  return () => {
    abonnes.delete(rappel);
    window.removeEventListener("storage", rappel);
  };
}

/** Pseudo gardé dans le navigateur : aucune inscription, rien n'est envoyé avant d'entrer dans un salon. */
export function usePseudo() {
  const pseudo = useSyncExternalStore(
    sAbonner,
    () => localStorage.getItem(CLE) ?? "",
    () => null,
  );
  const changer = useCallback((valeur: string) => {
    localStorage.setItem(CLE, valeur);
    abonnes.forEach((a) => a());
  }, []);
  return [pseudo, changer] as const;
}
