# Together

Plateforme d'appels de groupe (audio et vidéo, jusqu'à 10 personnes) pour pratiquer une langue. Pas d'inscription : un pseudo suffit.

## Stack
- Next.js 16 (App Router) + Tailwind CSS 4
- LiveKit Cloud pour les appels (offre gratuite) : salons, vidéo, chat intégré
- Hébergement : Vercel

Les salons sont des « rooms » LiveKit : leurs métadonnées (sujet, langue, niveau) sont stockées dans LiveKit, et un salon vide se ferme tout seul (2 minutes après le départ du dernier participant, 5 minutes s'il n'a jamais été rejoint). Aucune base de données n'est nécessaire pour l'instant.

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
