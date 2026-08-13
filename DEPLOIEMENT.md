# Mise en ligne provisoire (Vercel)

## Une seule fois

1. **GitHub** : créer un dépôt vide `UnionRL-www` (privé) sur le compte perso de JC,
   sans README ni .gitignore. Donner l'URL à Claude, qui pousse le code.
2. **Vercel** : sur vercel.com → « Sign up » → « Continue with GitHub » (compte
   perso) → « Add New → Project » → importer `UnionRL-www` → AVANT de cliquer
   Deploy, ouvrir « Environment Variables » et recopier une à une les lignes
   du fichier `.env.local` du projet (nom = valeur) :
   - `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`
   - `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `ADMIN_ALLOWED_EMAILS`
   - `OPENAI_API_KEY`, `OPENAI_MODEL`
   - `APP_URL` : mettre provisoirement `https://unionrl-www.vercel.app` (à corriger
     à l'étape 3 si Vercel attribue un autre nom)
3. **Après le premier déploiement** : noter l'adresse réelle attribuée
   (ex. `https://unionrl-www-xyz.vercel.app`) puis :
   - corriger `APP_URL` dans Vercel (Settings → Environment Variables) et
     redéployer (Deployments → ⋯ → Redeploy) ;
   - dans Azure (app UnionRL-Events-API → Authentification), ajouter l'URI de
     redirection `https://<adresse-reelle>/api/admin/ms-callback` pour que la
     connexion Microsoft fonctionne en ligne.

## Au quotidien (pendant la phase provisoire)

- Chaque `git push` sur GitHub redéploie le site automatiquement (~2 min).
- ⚠️ L'interface `/admin` en ligne permet de se connecter et de consulter,
  mais les MODIFICATIONS n'y fonctionnent pas encore (disque Vercel en
  lecture seule) : pendant cette phase, les contenus se modifient en local
  (admin sur http://localhost:3010) puis « Claude, pousse les contenus ».
  Le branchement « chaque modification = commit GitHub » est prévu pour la
  version définitive.
- Le site provisoire est masqué des moteurs de recherche (src/app/robots.ts) ;
  à retirer au lancement officiel.

## Au lancement officiel (plus tard)

- Basculer le domaine union-rochefort-longvilliers.fr vers Vercel,
  AssoConnect sur une sous-adresse (cf. commentaire dans adhesion-don.tsx).
- Ouvrir robots.ts (allow) et déclarer le domaine dans APP_URL + Azure.
- Brancher le backend « commit GitHub » dans src/lib/content-store.ts.
