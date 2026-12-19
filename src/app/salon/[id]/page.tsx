import { Suspense } from "react";
import { Salon } from "./Salon";

export default function Page() {
  return (
    <Suspense fallback={<p className="p-8 text-doux">Chargement…</p>}>
      <Salon />
    </Suspense>
  );
}
