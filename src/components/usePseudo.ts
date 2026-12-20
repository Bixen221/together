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

/** Pseudo à utiliser : celui saisi, sinon un pseudo d'invité généré une fois et gardé. */
export function pseudoFinal(saisi: string | null) {
  const propre = (saisi ?? "").trim();
  if (propre) return propre;
  const invite = `Invité ${Math.floor(1000 + Math.random() * 9000)}`;
  localStorage.setItem(CLE, invite);
  abonnes.forEach((a) => a());
  return invite;
}
