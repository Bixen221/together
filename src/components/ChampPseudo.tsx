"use client";
import { usePseudo } from "@/components/usePseudo";

/** Champ pseudo des pop-ups. Facultatif : vide, un pseudo d'invité est choisi. */
export function ChampPseudo({ id, autoFocus }: { id: string; autoFocus?: boolean }) {
  const [pseudo, setPseudo] = usePseudo();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        Votre pseudo <span className="font-normal text-doux">(facultatif)</span>
      </label>
      <input
        id={id}
        className="champ mt-1.5"
        placeholder="Ex. Awa, Tom, Lina…"
        maxLength={24}
        value={pseudo ?? ""}
        onChange={(e) => setPseudo(e.target.value)}
        autoComplete="off"
        autoFocus={autoFocus}
      />
    </div>
  );
}
