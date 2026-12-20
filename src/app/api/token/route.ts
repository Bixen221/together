import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import {
  configLiveKit,
  DROITS_ATTENTE,
  DROITS_COMPLETS,
  estAdmis,
  estProprietaire,
  estProprio,
  lireMeta,
  nettoyer,
  serviceSalons,
  STATUT,
} from "@/lib/livekit";

export async function POST(request: Request) {
  const corps = await request.json().catch(() => ({}));
  const salon = nettoyer(corps.salon, 40);
  const pseudo = nettoyer(corps.pseudo, 24);
  if (!salon || pseudo.length < 2) {
    return NextResponse.json({ erreur: "Salon ou pseudo manquant" }, { status: 400 });
  }

  const service = serviceSalons();
  const [room] = await service.listRooms([salon]);
  const meta = lireMeta(room?.metadata);
  if (!room || !meta) {
    return NextResponse.json({ erreur: "Ce salon n'existe plus." }, { status: 404 });
  }

  const participants = room.numParticipants > 0 ? await service.listParticipants(salon) : [];
  const proprio = estProprietaire(meta, corps.cle);
  if (participants.filter(estAdmis).length >= meta.places) {
    return NextResponse.json({ erreur: "Ce salon est complet." }, { status: 409 });
  }

  // Le propriétaire entre directement. Les autres attendent son accord,
  // sauf s'il n'est pas là : on ne bloque pas un salon dont le créateur est parti.
  const proprioPresent = participants.some(estProprio);
  const admis = proprio || !proprioPresent;

  const { url, apiKey, apiSecret } = configLiveKit();
  const jeton = new AccessToken(apiKey, apiSecret, {
    // Le suffixe évite les conflits quand deux personnes choisissent le même pseudo.
    identity: `${pseudo}#${randomBytes(3).toString("hex")}`,
    name: pseudo,
    ttl: "4h",
    attributes: { statut: admis ? STATUT.admis : STATUT.attente, role: proprio ? "proprio" : "membre" },
  });
  jeton.addGrant({ room: salon, roomJoin: true, ...(admis ? DROITS_COMPLETS : DROITS_ATTENTE) });

  return NextResponse.json({
    jeton: await jeton.toJwt(),
    url,
    statut: admis ? STATUT.admis : STATUT.attente,
    proprio,
    salon: { titre: meta.titre, langues: meta.langues, niveau: meta.niveau, places: meta.places, creePar: meta.creePar },
  });
}
