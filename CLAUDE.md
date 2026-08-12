<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Union de Rochefort Longvilliers — site de l'association

Site vitrine de l'Union de Rochefort Longvilliers, association loi 1901 des villages de Rochefort-en-Yvelines et Longvilliers. Contenu en français.

## Stack (calquée sur versaia_www)

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript strict
- Tailwind CSS 4 (config dans `src/app/globals.css`, pas de tailwind.config)
- shadcn/ui style `radix-nova` (`components.json`), composants dans `src/components/ui`
- Icônes lucide-react ; SVG importés comme composants React via SVGR (`import Logo from "./logo.svg"`)
- Alias `@/*` → `./src/*`

## Administration (/admin)

- Contenus modifiables (activités, actualités, lettres) dans `data/content/*.json`,
  lus par les chargeurs de `src/content/` et écrits par les API `/api/admin/*`.
- Authentification : mot de passe unique (`ADMIN_PASSWORD` dans .env.local),
  session cookie signée HMAC (`ADMIN_SESSION_SECRET`), helpers dans
  `src/lib/admin-auth.ts`.
- ⚠️ `src/lib/content-store.ts` écrit sur le disque local : fonctionne en dev
  et sur serveur classique, PAS sur Vercel (FS lecture seule). À la mise en
  ligne, brancher un backend « commit GitHub » dans content-store.

## Structure

- `src/app` — routes App Router (racine en français, pas de segment [lang])
- `src/components` — composants du site ; `src/components/ui` réservé à shadcn
- `src/lib/site.ts` — nom, description, URL du site (source unique)
- `src/content` — contenus éditoriaux (à alimenter depuis le prototype)
- `assets` — sources graphiques du prototype ; `public` — fichiers servis tels quels

## Commandes

- `npm run dev` — serveur de dev sur http://localhost:3010
- `npm run build` / `npm run start` — build et serveur de prod (port 3010)
- `npm run lint`

## Règles de travail

- Travailler en local ; commit + push uniquement sur demande explicite de JC.
- Jamais de suppression de fichiers sans validation explicite de JC.
