import { trouverLangue } from "@/lib/langues";

export function PastilleLangue({ code, taille = "sm" }: { code: string; taille?: "sm" | "md" }) {
  const l = trouverLangue(code);
  if (!l) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium text-white ${
        taille === "md" ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs"
      }`}
      style={{ background: l.couleur }}
    >
      {l.natif}
    </span>
  );
}
