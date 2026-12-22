"use client";
import { useEffect, useRef } from "react";

/** Fenêtre modale basée sur <dialog> : plein écran en bas sur mobile, centrée sur grand écran. */
export function Modale({
  ouverte,
  onFermer,
  titre,
  children,
}: {
  ouverte: boolean;
  onFermer: () => void;
  titre: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (ouverte && !d.open) d.showModal();
    if (!ouverte && d.open) d.close();
    // Next.js garde la page précédente en mémoire (masquée) après une navigation :
    // une modale restée ouverte bloquerait alors toute la page suivante.
    return () => {
      if (d.open) d.close();
    };
  }, [ouverte]);

  return (
    <dialog
      ref={ref}
      onClose={onFermer}
      onClick={(e) => e.target === ref.current && onFermer()}
      className="modale m-0 mt-auto w-full max-w-none rounded-t-3xl bg-carte p-0 text-encre backdrop:bg-black/40 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="max-h-[90dvh] overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-titres text-2xl font-bold">{titre}</h2>
          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer"
            className="grid size-10 place-items-center rounded-full text-2xl leading-none text-doux hover:bg-voile"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
