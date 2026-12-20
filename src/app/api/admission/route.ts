import { NextResponse } from "next/server";
import { DROITS_COMPLETS, estAdmis, estProprietaire, lireMeta, nettoyer, serviceSalons, STATUT } from "@/lib/livekit";

/**
 * Le propriétaire accepte ou refuse une personne en salle d'attente,
 * ou exclut un participant à tout moment.
 */
export async function POST(request: Request) {
  const corps = await request.json().catch(() => ({}));
  const salon = nettoyer(corps.salon, 40);
  const identite = typeof corps.identite === "string" ? corps.identite.slice(0, 64) : "";
  const decision = corps.decision;
  if (!salon || !identite || !["accepter", "refuser", "exclure"].includes(decision)) {
    return NextResponse.json({ erreur: "Requête invalide" }, { status: 400 });
  }

  const service = serviceSalons();
  const [room] = await service.listRooms([salon]);
  const meta = lireMeta(room?.metadata);
  if (!room || !meta) return NextResponse.json({ erreur: "Ce salon n'existe plus." }, { status: 404 });
  if (!estProprietaire(meta, corps.cle)) {
    return NextResponse.json({ erreur: "Seul le propriétaire du salon peut faire ça." }, { status: 403 });
  }

  if (decision === "refuser" || decision === "exclure") {
    await service.removeParticipant(salon, identite).catch(() => undefined);
    return NextResponse.json({ ok: true });
  }

  const participants = await service.listParticipants(salon);
  if (participants.filter(estAdmis).length >= meta.places) {
    return NextResponse.json({ erreur: "Le salon est complet." }, { status: 409 });
  }
  await service.updateParticipant(salon, identite, {
    permission: DROITS_COMPLETS,
    attributes: { statut: STATUT.admis },
  });
  return NextResponse.json({ ok: true });
}
