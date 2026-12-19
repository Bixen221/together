import "server-only";
import { RoomServiceClient } from "livekit-server-sdk";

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

export type MetaSalon = { titre: string; langue: string; niveau: string; creePar: string };

export function lireMeta(metadata: string | undefined): MetaSalon | null {
  if (!metadata) return null;
  try {
    return JSON.parse(metadata) as MetaSalon;
  } catch {
    return null;
  }
}

/** Nettoie un texte saisi par un visiteur : espaces, longueur, caractères de contrôle. */
export function nettoyer(texte: unknown, max: number) {
  if (typeof texte !== "string") return "";
  return texte.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}
