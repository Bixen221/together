import { Suspense } from "react";
import { Salons } from "./Salons";

export default function Page() {
  return (
    <Suspense fallback={<p className="p-8 text-doux">Chargement…</p>}>
      <Salons />
    </Suspense>
  );
}
