<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Union de Rochefort Longvilliers — site de l'association

Site vitrine de l'Union de Rochefort Longvilliers, association loi 1901 des villages de Rochefort-en-Yvelines et Longvilliers. Contenu en français.

## ⚠️ Règle première — SPECIFICATIONS.md fait autorité

**`SPECIFICATIONS.md` est la référence du projet. Rien ne se fait en dehors.**

1. **Avant toute évolution** : lire `SPECIFICATIONS.md`. Il dit ce qui existe,
   pourquoi, et ce qui reste ouvert (§ 12). Ne pas redécouvrir le projet en
   lisant le code alors que le document est là.
2. **Si une demande contredit les spécifications** : le dire à JC *avant* de
   coder. Soit la demande se reformule, soit la spécification évolue — mais
   jamais deux versions de la vérité en silence.
3. **Après toute évolution** : mettre à jour la section concernée du document,
   dans le même mouvement que le code. Le travail n'est pas fini quand le code
   marche ; il est fini quand les spécifications le décrivent. Mettre aussi à
   jour `§ 12 Points ouverts` et, si un choix structurant a été fait,
   `§ 13 Journal des décisions` — **avec sa raison**, qui vaut plus que la
   décision elle-même.
4. **Une spécification périmée est plus nuisible qu'absente**, parce qu'on lui
   fait confiance. En cas de doute, vérifier dans le code et corriger le
   document.

## ⚠️ Règle seconde — la formation suit l'application

**Toute évolution majeure se répercute sur le support de formation, dans le même
mouvement que le code et les spécifications.** Est majeure toute évolution qui
change ce qu'un administrateur voit ou fait : un écran ajouté ou retiré, un
champ qui apparaît ou disparaît, un bouton déplacé, un droit élargi ou restreint,
la façon de se connecter, une adresse du site.

Deux supports, une seule vérité :

- le PowerPoint — `formation/generateur/formation.js`, qui le régénère ;
- le site en ligne — `formation/site/`, contenu dans `src/contenu/formation.ts`.

Concrètement : mettre à jour le texte des deux, **refaire la capture d'écran
concernée** si l'écran a changé, régénérer le PowerPoint, et le dire à JC. Une
formation qui décrit un écran disparu fait perdre confiance à des bénévoles qui
n'en ont déjà pas beaucoup. `formation/` est hors dépôt (`.gitignore`) ; le site
en ligne a son propre dépôt.

## 🔴 Règle troisième — SharePoint fait foi, pas `data/content/`

**Modifier un fichier de `data/content/` ne change RIEN pour les visiteurs.**
En production — et sur le serveur de développement, qui lit la même source —
le site lit **SharePoint**. La copie du dépôt n'est qu'un repli, servi au
premier démarrage ou quand SharePoint est injoignable. Les deux divergent
silencieusement, sans le moindre signe.

Le 8 décembre 2026, neuf comptes d'administrateurs écrits à la main dans
`data/content/comptes.json` ne sont jamais arrivés en ligne : pendant trois
jours le site n'a connu que deux comptes, et le président ne pouvait plus s'y
connecter. Découvert vingt minutes avant la formation. Détail au § 8.1 des
spécifications.

1. **Ne jamais modifier un JSON de contenu à la main** pour changer le site.
   Passer par l'administration, qui écrit dans SharePoint.
2. **Avant de conclure quoi que ce soit** sur le comportement du site, lire la
   donnée réelle : `node scripts/voir-contenu-sharepoint.mjs <fichier>`.
3. **Au moindre doute, dix secondes** :
   `node scripts/comparer-contenu-sharepoint.mjs` — il compare les deux copies
   fichier par fichier.
4. Réaligner, si c'est le dépôt qui a raison :
   `node scripts/pousser-contenu-sharepoint.mjs <fichier> --ecrire`
   (simulation par défaut, sauvegarde avant écriture).

## Stack (calquée sur versaia_www)

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript strict
- Tailwind CSS 4 (config dans `src/app/globals.css`, pas de tailwind.config)
- shadcn/ui style `radix-nova` (`components.json`), composants dans `src/components/ui`
- Icônes lucide-react ; SVG importés comme composants React via SVGR (`import Logo from "./logo.svg"`)
- Alias `@/*` → `./src/*`

## Administration (/admin)

Détail complet dans `SPECIFICATIONS.md` (§ 4 à § 8). L'essentiel :

- Contenus modifiables dans `data/content/*.json` (8 fichiers), lus par les
  chargeurs de `src/content/` et écrits par les API `/api/admin/*`.
- **Droits à 3 niveaux** (`src/lib/acces.ts`, `src/lib/roles.ts`) :
  `super` > `contenu` > `responsable`. Comptes dans `comptes.json`, connexion
  par Microsoft (Entra ID) ou identifiant + mot de passe (scrypt).
  **Le rôle est relu à chaque requête**, il n'est jamais porté par le jeton.
  `ADMIN_PASSWORD` et `ADMIN_ALLOWED_EMAILS` ne sont plus que des accès de
  secours super-administrateur.
- **Stockage à deux magasins** (`src/lib/content-store.ts`) : SharePoint via
  Microsoft Graph (`src/lib/graph.ts`) si `SP_SITE` est défini — le mode de
  production, le disque de Vercel étant en lecture seule — sinon disque local.
  Diagnostic : `node scripts/verifier-sharepoint.mjs`.
- ⚠️ **Verrou connu** : les 5 modules de `src/content/` lisent le JSON par un
  `import` figé à la compilation. Une modification faite dans l'administration
  n'apparaît donc pas sur le site public sans redéploiement. Voir
  `SPECIFICATIONS.md` § 8.2 — c'est le point ouvert n° 1.

## Structure

- `src/app` — routes App Router (racine en français, pas de segment [lang])
- `src/components` — composants du site ; `src/components/ui` réservé à shadcn
- `src/lib/site.ts` — nom, description, URL du site (source unique)
- `src/content` — chargeurs et types des contenus éditoriaux
- `src/lib` — accès et rôles, stockage, nettoyage HTML, rendu des lettres
- `data/content` — contenus modifiables (JSON)
- `scripts` — outils hors application
- `assets` — sources graphiques du prototype ; `public` — fichiers servis tels quels
- `union-rl-vite-tailwind/` et `unionrl-events-api/` — **hors périmètre**,
  exclus par .gitignore, contiennent des identifiants Azure à ne jamais pousser

## Commandes

- `npm run dev` — serveur de dev sur http://localhost:3010
- `npm run build` / `npm run start` — build et serveur de prod (port 3010)
- `npm run lint` ; `npx tsc --noEmit` — vérification des types
- `node scripts/verifier-sharepoint.mjs` — diagnostic du stockage SharePoint

## Règles de travail

- **Partir de `SPECIFICATIONS.md` et le mettre à jour** (voir la règle première).
- Travailler en local ; commit + push uniquement sur demande explicite de JC,
  et « commit » veut dire commit **et** push.
- Jamais de suppression de fichiers sans validation explicite de JC ;
  préférer les solutions réversibles.
- Écrire à JC en français, y compris sur les sujets techniques.
