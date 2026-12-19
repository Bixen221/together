import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import { configLiveKit, lireMeta, nettoyer, serviceSalons } from "@/lib/livekit";
import { MAX_PARTICIPANTS } from "@/lib/langues";

export async function POST(request: Request) {
  const corps = await request.json().catch(() => ({}));
  const salon = nettoyer(corps.salon, 40);
  const pseudo = nettoyer(corps.pseudo, 24);
  if (!salon || pseudo.length < 2) {
    return NextResponse.json({ erreur: "Salon ou pseudo manquant" }, { status: 400 });
  }

  const [room] = await serviceSalons().listRooms([salon]);
  if (!room) {
    return NextResponse.json({ erreur: "Ce salon n'existe plus." }, { status: 404 });
  }
  if (room.numParticipants >= MAX_PARTICIPANTS) {
    return NextResponse.json({ erreur: "Ce salon est complet." }, { status: 409 });
  }

  const { url, apiKey, apiSecret } = configLiveKit();
  const jeton = new AccessToken(apiKey, apiSecret, {
    // Le suffixe évite les conflits quand deux personnes choisissent le même pseudo.
    identity: `${pseudo}#${randomBytes(3).toString("hex")}`,
    name: pseudo,
    ttl: "4h",
  });
  jeton.addGrant({ room: salon, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true });

  return NextResponse.json({
    jeton: await jeton.toJwt(),
    url,
    salon: lireMeta(room.metadata),
  });
}
