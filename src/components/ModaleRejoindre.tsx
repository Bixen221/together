"use client";
import { useRouter } from "next/navigation";
import { ChampPseudo } from "@/components/ChampPseudo";
import { PastilleLangue } from "@/components/Langues";
import { Modale } from "@/components/Modale";
import { pseudoFinal, usePseudo } from "@/components/usePseudo";
import type { SalonPublic } from "@/lib/langues";

/** Pop-up d'entrée dans un salon : on choisit son pseudo, puis on entre directement. */
export function ModaleRejoindre({ salon, onFermer }: { salon: SalonPublic | null; onFermer: () => void }) {
  const router = useRouter();
  const [pseudo, setPseudo] = usePseudo();

  function entrer(e: React.FormEvent) {
    e.preventDefault();
    if (!salon) return;
    pseudoFinal(pseudo);
    sessionStorage.setItem(`together:auto:${salon.id}`, "1");
    onFermer();
    router.push(`/salon/${salon.id}`);
  }

  return (
    <Modale ouverte={salon !== null} onFermer={onFermer} titre="Rejoindre le salon">
      {salon && (
        <form onSubmit={entrer} className="space-y-5">
          <div className="rounded-2xl bg-voile p-4">
            <div className="flex flex-wrap gap-1.5">
              {salon.langues.map((c) => (
                <PastilleLangue key={c} code={c} />
              ))}
              <span className="rounded-full bg-carte px-2.5 py-0.5 text-xs font-medium text-doux">{salon.niveau}</span>
            </div>
            <p className="mt-2 font-semibold">{salon.titre}</p>
            <p className="text-sm text-doux">
              Animé par {salon.creePar} · {salon.presents}/{salon.places} participants
            </p>
          </div>
          <ChampPseudo id="pseudo-rejoindre" valeur={pseudo ?? ""} onChange={setPseudo} autoFocus />
          <p className="text-sm text-doux">
            Le propriétaire du salon va recevoir votre demande. Vous entrerez micro allumé et caméra coupée.
          </p>
          <button className="bouton w-full py-4">Entrer dans le salon</button>
        </form>
      )}
    </Modale>
  );
}
