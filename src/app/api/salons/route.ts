import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { estAdmis, estEnAttente, estProprio, hacher, lireMeta, nettoyer, serviceSalons } from "@/lib/livekit";
import { DELAI_RETOUR_S, LANGUES_MAX, NIVEAUX, PLACES_MAX, PLACES_MIN, trouverLangue, type SalonPublic } from "@/lib/langues";

// Anti-abus simple : au plus 5 salons créés par adresse IP et par tranche de 10 minutes.
// La mémoire est propre à chaque instance serveur : c'est un frein, pas une garantie.
const creations = new Map<string, number[]>();
const FENETRE_MS = 10 * 60 * 1000;
const MAX_CREATIONS = 5;

function tropDeCreations(ip: string) {
  const maintenant = Date.now();
  const recentes = (creations.get(ip) ?? []).filter((t) => maintenant - t < FENETRE_MS);
  const refus = recentes.length >= MAX_CREATIONS;
  if (!refus) recentes.push(maintenant);
  creations.set(ip, recentes);
  return refus;
}

export async function GET(request: Request) {
  const filtre = new URL(request.url).searchParams.get("langue");
  const service = serviceSalons();
  const rooms = await service.listRooms();

  const salons = await Promise.all(
    rooms.map(async (room): Promise<SalonPublic | null> => {
      const meta = lireMeta(room.metadata);
      if (!meta) return null;
      if (filtre && !meta.langues.includes(filtre)) return null;
      // room.numParticipants a quelques secondes de retard : un salon tout neuf serait masqué à tort.
      const participants = await service.listParticipants(room.name).catch(() => []);
      // Sans son propriétaire, un salon n'est pas encore ouvert ou va fermer : on ne le montre pas.
      if (!participants.some(estProprio)) return null;
      return {
        id: room.name,
        titre: meta.titre,
        langues: meta.langues,
        niveau: meta.niveau,
        creePar: meta.creePar,
        places: meta.places,
        presents: participants.filter(estAdmis).length,
        enAttente: participants.filter(estEnAttente).length,
        creeLe: Number(room.creationTime) * 1000,
      };
    }),
  );

  const liste = salons
    .filter((s): s is SalonPublic => s !== null)
    .sort((a, b) => b.presents - a.presents || b.creeLe - a.creeLe);
  // Le CDN de Vercel garde la réponse 5 s : tous les visiteurs d'une même fenêtre partagent un seul calcul.
  return NextResponse.json(
    { salons: liste },
    { headers: { "Cache-Control": "public, s-maxage=5" } },
  );
}

export async function POST(request: Request) {
  const corps = await request.json().catch(() => ({}));
  const pseudo = nettoyer(corps.pseudo, 24) || "Invité";
  const niveau = NIVEAUX.includes(corps.niveau) ? corps.niveau : NIVEAUX[0];
  const places = Math.round(Number(corps.places));
  const langues: string[] = Array.isArray(corps.langues)
    ? [...new Set<string>(corps.langues.filter((c: unknown) => typeof c === "string" && trouverLangue(c)))]
    : [];

  if (langues.length < 1 || langues.length > LANGUES_MAX) {
    return NextResponse.json({ erreur: `Choisissez 1 ou ${LANGUES_MAX} langues` }, { status: 400 });
  }
  if (!(places >= PLACES_MIN && places <= PLACES_MAX)) {
    return NextResponse.json({ erreur: `Le nombre de places va de ${PLACES_MIN} à ${PLACES_MAX}` }, { status: 400 });
  }
  // Le sujet est facultatif : sans sujet, on nomme le salon d'après ses langues.
  const titre =
    nettoyer(corps.titre, 60) ||
    `Discussion en ${langues.map((c) => trouverLangue(c)!.nom.toLowerCase()).join(" et ")}`;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "inconnue";
  if (tropDeCreations(ip)) {
    return NextResponse.json({ erreur: "Trop de salons créés. Réessayez dans quelques minutes." }, { status: 429 });
  }

  const id = randomBytes(6).toString("hex");
  const cle = randomBytes(24).toString("hex");
  await serviceSalons().createRoom({
    name: id,
    // Un salon jamais rejoint disparaît après 5 minutes, un salon vidé après DELAI_RETOUR_S.
    emptyTimeout: 5 * 60,
    departureTimeout: DELAI_RETOUR_S,
    // Quelques places en plus pour les personnes en salle d'attente.
    maxParticipants: places + 5,
    metadata: JSON.stringify({ titre, langues, niveau, places, creePar: pseudo, hashCle: hacher(cle) }),
  });
  return NextResponse.json({ id, cle }, { status: 201 });
}
