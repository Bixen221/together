# Together

Plateforme d'appels de groupe (audio et vidéo, jusqu'à 10 personnes) pour pratiquer une langue. Pas d'inscription : un pseudo suffit.

## Stack
- Next.js 16 (App Router) + Tailwind CSS 4
- LiveKit Cloud pour les appels (offre gratuite) : salons, vidéo, chat intégré
- Hébergement : Vercel

Les salons sont des « rooms » LiveKit : leurs métadonnées (sujet, langue, niveau) sont stockées dans LiveKit, et un salon ferme quand son propriétaire le quitte (ou au bout de 5 minutes s'il n'a jamais été rejoint). Aucune base de données n'est nécessaire pour l'instant.

### Validation par le propriétaire
À la création, le serveur remet au créateur une clé secrète (gardée dans son navigateur, seule son empreinte SHA-256 est stockée dans LiveKit). Les autres entrent sans droits (attribut `statut=attente`) et le propriétaire les accepte ou les refuse via `/api/admission`. Si le propriétaire n'est pas là, ils attendent son retour ou la fermeture du salon.

### Fermeture du salon
Quand le propriétaire clique sur « Quitter », `/api/fermeture` supprime la room : tout le monde sort et le salon disparaît de l'accueil. S'il ferme ou recharge la page, ou perd sa connexion, le salon est masqué de l'accueil et il a 30 secondes pour revenir avant la fermeture.

### PWA
`src/app/manifest.ts`, icônes dans `public/icons`, service worker `public/sw.js` (page hors ligne uniquement, rien d'autre en cache).

## Lancer en local
```bash
cp .env.example .env.local
```
Remplissez `.env.local` avec les clés de votre projet LiveKit Cloud (Settings > API Keys), puis :
```bash
npm install
```
```bash
npm run dev
```

## Variables d'environnement (Vercel aussi)
| Variable | Rôle |
|---|---|
| `LIVEKIT_URL` | URL `wss://…livekit.cloud` du projet |
| `LIVEKIT_API_KEY` | Clé API (serveur uniquement) |
| `LIVEKIT_API_SECRET` | Secret API (serveur uniquement, jamais en `NEXT_PUBLIC_`) |
