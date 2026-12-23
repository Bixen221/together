"use client";

/** Champ pseudo des pop-ups. Facultatif : vide, un pseudo d'invité est choisi. */
export function ChampPseudo({
  id,
  valeur,
  onChange,
  autoFocus,
}: {
  id: string;
  valeur: string;
  onChange: (valeur: string) => void;
  autoFocus?: boolean;
}) {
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
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        autoFocus={autoFocus}
      />
    </div>
  );
}
