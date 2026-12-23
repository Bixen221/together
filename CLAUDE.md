@AGENTS.md

# Together : consignes pour Claude

Plateforme d'appels de groupe (audio + vidéo, 2 à 10 personnes) pour pratiquer une langue, **sans inscription** (un pseudo suffit). Interface et code en français.

## Stack
- Next.js 16 App Router, `cacheComponents: true`, Tailwind CSS 4, TypeScript.
- LiveKit Cloud (offre gratuite) pour les appels, la discussion écrite et le stockage des salons.
- Vercel (déploiement automatique à chaque push sur `main`). Production : https://together-lime-eight.vercel.app
- Pas de base de données : ne pas ajouter Supabase sans en parler.

## Architecture
- **Un salon = une room LiveKit.** Ses infos (`titre`, `langues` (1 ou 2), `niveau`, `places`, `creePar`, `hashCle`) sont en JSON dans les métadonnées de la room. Voir `src/lib/livekit.ts`.
- Les rooms se ferment seules : `emptyTimeout` 5 min, `departureTimeout` 30 s (`DELAI_RETOUR_S`). `maxParticipants = places + 5` pour laisser de la place à la salle d'attente.
- **Validation par le propriétaire** :
  - `POST /api/salons` renvoie `{ id, cle }`. La clé reste dans le navigateur du créateur (`localStorage` `together:cle:<id>`). Seul son SHA-256 est stocké (`hashCle`), et il ne doit jamais sortir du serveur.
  - `POST /api/token` : propriétaire (clé valide), alors entrée directe. Sinon, même si le propriétaire est absent, jeton sans droits et attribut `statut=attente`.
  - `POST /api/admission` (clé requise) : `accepter` donne les droits complets et `statut=admis`, `refuser` retire le participant.
  - Les places comptent seulement les admis (`estAdmis`). Les personnes en attente sont masquées de la grille (`src/components/Conference.tsx`).
- **Le salon ferme quand le propriétaire part** (demande de Babacar) :
  - Clic sur « Quitter » : `POST /api/fermeture` avec la clé, `deleteRoom` immédiat. Les invités reçoivent `ROOM_DELETED` et voient « Salon fermé ».
  - Page fermée, rechargée ou coupure : les invités (`SurveillanceProprio`) attendent `DELAI_RETOUR_S` puis appellent `/api/fermeture` sans clé. Le serveur vérifie que le propriétaire est absent.
  - `GET /api/salons` ne montre que les salons dont le propriétaire est présent.
- `src/components/Conference.tsx` est une copie traduite de `VideoConference`/`ControlBar`/`Chat` de `@livekit/components-react`, dont les libellés sont en anglais en dur. Garder les libellés en français.
- Discussion (`src/components/Discussion.tsx`) : clavier de l'appareil, sans sélecteur d'émojis ni stickers (demande de Babacar). On répond en touchant un message ou en le glissant vers la droite, ou avec la flèche sur ordinateur. Safari iOS n'ouvre le clavier que pour un focus donné dans un `click`, pas dans un `touchend` après glissement. Le champ reste en 16 px minimum, sinon iOS zoome.
- PWA : `src/app/manifest.ts`, icônes `public/icons/`, `public/sw.js`. Le service worker ne met en cache que la page hors ligne : ne jamais y cacher l'API ni les appels. Pas de bouton « Installer l'app » (demande de Babacar) : ne pas le remettre.

## Économie des quotas gratuits
- L'accueil rafraîchit `/api/salons` toutes les 10 s, seulement onglet visible. La réponse est cachée 5 s par le CDN (`s-maxage=5`, sans stale-while-revalidate : un nouveau salon apparaît en 15 s au pire). Ne pas réduire ces valeurs sans raison : offre Hobby de Vercel = 1 M d'appels de fonction par mois.

## Couleurs
- Fond blanc, couleur principale `#14539A` (choix de Babacar). Les couleurs sont des variables dans `src/app/globals.css` : ne pas en écrire en dur dans les composants.
- `accent-clair` remplace `accent` pour les petits éléments sur le fond sombre de l'appel. `erreur` (rouge) sert aux erreurs et à l'exclusion.

## Pièges connus
- Avec `cacheComponents`, une page client qui utilise `useParams` doit être enveloppée dans `<Suspense>` (voir `src/app/salon/[id]/page.tsx`). `export const dynamic` est interdit dans les routes.
- Next 16 garde la page quittée montée (masquée) : une `<dialog>` restée ouverte bloque les clics de la page suivante. `Modale` se ferme au démontage, garder ce comportement.
- Les classes `.champ` et `.bouton` sont dans `@layer components` : sans ça, elles écrasent les utilitaires comme `hidden`.
- La règle ESLint `react-hooks/refs` interdit de lire `ref.current` pendant le rendu.

## Variables d'environnement (serveur uniquement)
`LIVEKIT_URL` (wss://…), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. Jamais de préfixe `NEXT_PUBLIC_`. `.env*` est ignoré par Git.

## Avant de pousser
```bash
npm run lint && npm run build
```
Mobile first : vérifier chaque écran en 375 px de large, puis sur ordinateur.
Tester la validation avec deux onglets : le second doit ignorer la clé du propriétaire (sinon il entre comme propriétaire).
