import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { RoomServiceClient } from "livekit-server-sdk";
import type { ParticipantInfo } from "livekit-server-sdk";

export function configLiveKit() {
  const url = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!url || !apiKey || !apiSecret) {
    throw new Error("Variables LIVEKIT_URL, LIVEKIT_API_KEY et LIVEKIT_API_SECRET manquantes");
  }
  return { url, apiKey, apiSecret };
}

export function serviceSalons() {
  const { url, apiKey, apiSecret } = configLiveKit();
  return new RoomServiceClient(url.replace(/^wss?:\/\//, "https://"), apiKey, apiSecret);
}

/** Métadonnées stockées dans la room LiveKit. hashCle ne quitte jamais le serveur. */
export type MetaSalon = {
  titre: string;
  langues: string[];
  niveau: string;
  places: number;
  creePar: string;
  hashCle: string;
};

export function lireMeta(metadata: string | undefined): MetaSalon | null {
  if (!metadata) return null;
  try {
    const m = JSON.parse(metadata);
    return Array.isArray(m.langues) && typeof m.places === "number" ? (m as MetaSalon) : null;
  } catch {
    return null;
  }
}

export function hacher(cle: string) {
  return createHash("sha256").update(cle).digest("hex");
}

/** Vérifie la clé du propriétaire, remise au créateur du salon et gardée dans son navigateur. */
export function estProprietaire(meta: MetaSalon, cle: unknown) {
  if (typeof cle !== "string" || cle.length === 0) return false;
  const a = Buffer.from(hacher(cle));
  const b = Buffer.from(meta.hashCle);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Attributs LiveKit posés sur chaque participant.
export const STATUT = { attente: "attente", admis: "admis" } as const;

export const estAdmis = (p: ParticipantInfo) => p.attributes?.statut !== STATUT.attente;
export const estEnAttente = (p: ParticipantInfo) => p.attributes?.statut === STATUT.attente;
export const estProprio = (p: ParticipantInfo) => p.attributes?.role === "proprio";

export const DROITS_COMPLETS = { canPublish: true, canSubscribe: true, canPublishData: true };
export const DROITS_ATTENTE = { canPublish: false, canSubscribe: false, canPublishData: false };

/** Nettoie un texte saisi par un visiteur : espaces, longueur, caractères de contrôle. */
export function nettoyer(texte: unknown, max: number) {
  if (typeof texte !== "string") return "";
  return texte.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}
