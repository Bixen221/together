import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { lireMeta, nettoyer, serviceSalons } from "@/lib/livekit";
import { MAX_PARTICIPANTS, NIVEAUX, trouverLangue } from "@/lib/langues";

// Anti-abus simple : au plus 5 salons créés par adresse IP et par tranche de 10 minutes.
// La mémoire est propre à chaque instance serveur : c'est un frein, pas une garantie.
const creations = new Map<string, number[]>();
const FENETRE_MS = 10 * 60 * 1000;
const MAX_CREATIONS = 5;

function tropDeCreations(ip: string) {
  const maintenant = Date.now();
  const recentes = (creations.get(ip) ?? []).filter((t) => maintenant - t < FENETRE_MS);
  if (recentes.length >= MAX_CREATIONS) {
    creations.set(ip, recentes);
    return true;
  }
  recentes.push(maintenant);
  creations.set(ip, recentes);
  return false;
}

export async function GET(request: Request) {
  const langue = new URL(request.url).searchParams.get("langue") ?? "";
  if (!trouverLangue(langue)) {
    return NextResponse.json({ erreur: "Langue inconnue" }, { status: 400 });
  }
  const salons = await serviceSalons().listRooms();
  const liste = salons
    .map((s) => ({ s, meta: lireMeta(s.metadata) }))
    .filter(({ meta }) => meta?.langue === langue)
    .map(({ s, meta }) => ({
      id: s.name,
      titre: meta!.titre,
      niveau: meta!.niveau,
      creePar: meta!.creePar,
      participants: s.numParticipants,
      max: MAX_PARTICIPANTS,
      creeLe: Number(s.creationTime) * 1000,
    }))
    .sort((a, b) => b.participants - a.participants || b.creeLe - a.creeLe);
  return NextResponse.json({ salons: liste });
}

export async function POST(request: Request) {
  const corps = await request.json().catch(() => ({}));
  const langue = trouverLangue(corps.langue);
  const titre = nettoyer(corps.titre, 60);
  const pseudo = nettoyer(corps.pseudo, 24);
  const niveau = NIVEAUX.includes(corps.niveau) ? corps.niveau : NIVEAUX[0];

  if (!langue) return NextResponse.json({ erreur: "Langue inconnue" }, { status: 400 });
  if (titre.length < 3) return NextResponse.json({ erreur: "Le titre doit faire au moins 3 caractères" }, { status: 400 });
  if (pseudo.length < 2) return NextResponse.json({ erreur: "Pseudo manquant" }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "inconnue";
  if (tropDeCreations(ip)) {
    return NextResponse.json({ erreur: "Trop de salons créés. Réessayez dans quelques minutes." }, { status: 429 });
  }

  const id = `${langue.code}-${randomBytes(5).toString("hex")}`;
  await serviceSalons().createRoom({
    name: id,
    // Un salon jamais rejoint disparaît après 5 minutes, un salon vidé après 2 minutes.
    emptyTimeout: 5 * 60,
    departureTimeout: 2 * 60,
    maxParticipants: MAX_PARTICIPANTS,
    metadata: JSON.stringify({ titre, langue: langue.code, niveau, creePar: pseudo }),
  });
  return NextResponse.json({ id }, { status: 201 });
}
