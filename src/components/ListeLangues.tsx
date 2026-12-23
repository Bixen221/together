"use client";
import { useEffect, useId, useRef, useState } from "react";
import { LANGUES, LANGUES_MAX } from "@/lib/langues";

/** Liste déroulante des langues d'un salon : on en choisit une ou plusieurs, jusqu'à LANGUES_MAX. */
export function ListeLangues({ choisies, onChange }: { choisies: string[]; onChange: (codes: string[]) => void }) {
  const id = useId();
  const [ouverte, setOuverte] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const liste = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouverte) return;
    liste.current?.scrollIntoView({ block: "nearest" });
    const siDehors = (e: PointerEvent) => {
      if (!zone.current?.contains(e.target as Node)) setOuverte(false);
    };
    document.addEventListener("pointerdown", siDehors);
    return () => document.removeEventListener("pointerdown", siDehors);
  }, [ouverte]);

  function refermer() {
    setOuverte(false);
    bouton.current?.focus();
  }

  function basculer(code: string) {
    const suite = choisies.includes(code) ? choisies.filter((c) => c !== code) : [...choisies, code];
    onChange(suite);
    if (suite.length >= LANGUES_MAX) refermer();
  }

  const noms = choisies.map((c) => LANGUES.find((l) => l.code === c)?.natif).join(", ");

  return (
    <div
      ref={zone}
      className="relative"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !ouverte) return;
        e.preventDefault(); // Échap ferme la liste, pas toute la modale
        refermer();
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !zone.current?.contains(e.relatedTarget)) setOuverte(false);
      }}
    >
      <span id={`${id}-titre`} className="text-sm font-semibold">
        Langue du salon <span className="text-accent">*</span>{" "}
        <span className="font-normal text-doux">(1 ou {LANGUES_MAX} langues)</span>
      </span>
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouverte}
        aria-controls={`${id}-liste`}
        aria-labelledby={`${id}-titre ${id}-valeur`}
        onClick={() => setOuverte(!ouverte)}
        className="champ champ-liste mt-1.5 text-left"
      >
        <span id={`${id}-valeur`} className={`block truncate ${noms ? "" : "text-doux"}`}>
          {noms || "Choisir dans la liste"}
        </span>
      </button>
      {ouverte && (
        <div
          ref={liste}
          id={`${id}-liste`}
          role="group"
          aria-labelledby={`${id}-titre`}
          className="absolute inset-x-0 top-full z-10 mt-1 scroll-my-4 rounded-xl border border-trait bg-carte p-1 shadow-lg"
        >
          {LANGUES.map((l) => {
            const choisie = choisies.includes(l.code);
            const bloquee = !choisie && choisies.length >= LANGUES_MAX;
            return (
              <label
                key={l.code}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/30 ${
                  bloquee ? "cursor-not-allowed opacity-40" : "cursor-pointer hover:bg-voile"
                } ${choisie ? "bg-accent/5 font-semibold" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={choisie}
                  disabled={bloquee}
                  onChange={() => basculer(l.code)}
                  className="size-4 shrink-0 accent-[var(--accent)]"
                />
                {l.natif}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
