import { NextResponse } from "next/server";
import { estProprietaire, estProprio, lireMeta, nettoyer, serviceSalons } from "@/lib/livekit";
import { DELAI_RETOUR_S } from "@/lib/langues";

/**
 * Ferme un salon : tous les participants sortent et il disparaît de l'accueil.
 * - Avec la clé : le propriétaire quitte, fermeture immédiate.
 * - Sans clé : un participant signale que le propriétaire est parti depuis DELAI_RETOUR_S.
 *   Le serveur vérifie lui-même qu'il n'est plus là.
 */
export async function POST(request: Request) {
  const corps = await request.json().catch(() => ({}));
  const salon = nettoyer(corps.salon, 40);
  if (!salon) return NextResponse.json({ erreur: "Salon manquant" }, { status: 400 });

  const service = serviceSalons();
  const [room] = await service.listRooms([salon]);
  const meta = lireMeta(room?.metadata);
  if (!room || !meta) return NextResponse.json({ ok: true }); // déjà fermé

  if (!estProprietaire(meta, corps.cle)) {
    // Un salon tout neuf attend encore l'arrivée de son créateur.
    const age = Date.now() / 1000 - Number(room.creationTime);
    const participants = await service.listParticipants(salon);
    if (age < DELAI_RETOUR_S || participants.some(estProprio)) {
      return NextResponse.json({ erreur: "Le propriétaire est encore dans le salon." }, { status: 409 });
    }
  }

  await service.deleteRoom(salon);
  return NextResponse.json({ ok: true });
}
