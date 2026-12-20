export type Langue = { code: string; nom: string; natif: string; couleur: string };

export const LANGUES: Langue[] = [
  { code: "fr", nom: "Français", natif: "Français", couleur: "#2f5bea" },
  { code: "en", nom: "Anglais", natif: "English", couleur: "#d93f3f" },
  { code: "es", nom: "Espagnol", natif: "Español", couleur: "#e8a317" },
  { code: "de", nom: "Allemand", natif: "Deutsch", couleur: "#3a3a3a" },
  { code: "pt", nom: "Portugais", natif: "Português", couleur: "#1e8a4c" },
  { code: "it", nom: "Italien", natif: "Italiano", couleur: "#0f9d8a" },
  { code: "ar", nom: "Arabe", natif: "العربية", couleur: "#7a4fd1" },
  { code: "wo", nom: "Wolof", natif: "Wolof", couleur: "#c2571a" },
  { code: "zh", nom: "Chinois", natif: "中文", couleur: "#b3261e" },
  { code: "ja", nom: "Japonais", natif: "日本語", couleur: "#d14f8c" },
  { code: "ru", nom: "Russe", natif: "Русский", couleur: "#3c6e9f" },
  { code: "tr", nom: "Turc", natif: "Türkçe", couleur: "#8f2d56" },
];

export const NIVEAUX = ["Tous niveaux", "Débutant", "Intermédiaire", "Avancé", "Natif"] as const;

export const PLACES_MIN = 2;
export const PLACES_MAX = 10;
export const LANGUES_MAX = 2;

export function trouverLangue(code: string) {
  return LANGUES.find((l) => l.code === code);
}

/** Forme publique d'un salon, telle que l'API la renvoie. */
export type SalonPublic = {
  id: string;
  titre: string;
  langues: string[];
  niveau: string;
  creePar: string;
  places: number;
  presents: number;
  enAttente: number;
  creeLe: number;
};
