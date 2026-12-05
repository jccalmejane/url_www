# Mettre en service le stockage SharePoint

Procédure à faire **une seule fois**, pour que l'administration du site puisse
enregistrer ses modifications en ligne. Voir `SPECIFICATIONS.md` § 8 pour le
pourquoi, et § 7.1 pour l'architecture.

**Après chaque étape, lancer le vérificateur** — il dit précisément où on en est
et ce qui manque :

```powershell
node scripts/verifier-sharepoint.mjs
```

> **État : les cinq étapes sont faites.** Les modifications de l'administration
> sont **persistantes** en ligne et **visibles** sur le site public : les pages
> publiques lisent désormais le contenu à l'exécution, et non plus à la
> compilation (`SPECIFICATIONS.md` § 8.2).

---

## Étape 1 — Créer le site SharePoint ✅ *fait*

Site dédié au site web, isolé du reste des documents de l'association.

- Nom : **backoffice site Union**
- Adresse : <https://unionrl.sharepoint.com/sites/backofficesiteUnion>
- Bibliothèque : **Documents**
- Identifiant Graph du site :
  `unionrl.sharepoint.com,a5c7f6d1-346e-41dd-94a1-f3d8cd96e6f0,1f72768f-7cf1-4f02-aed9-cf04284a6fe5`

Dans `.env.local` (noter le `:` qui remplace le premier `/` — c'est le format
attendu par Microsoft Graph) :

```
SP_SITE=unionrl.sharepoint.com:/sites/backofficesiteUnion
SP_RACINE=
```

`SP_RACINE` permet de ranger toute l'arborescence dans un sous-dossier de la
bibliothèque. **Elle est laissée vide** : `data/content/` et `public/` sont
directement à la racine de « Documents partagés », ce qui est le plus lisible
quand on ouvre la bibliothèque dans SharePoint.

> La bibliothèque ne contient que `data/` et `public/`. Un dossier `contenu/`,
> reliquat d'un premier essai (il abritait aussi les témoins `.diagnostic/` du
> vérificateur), a été supprimé le 5 décembre 2026.

---

## Étape 2 — Autoriser l'application (Entra ID) ✅ *fait*

> Le jeton porte `Sites.Selected`, et rien d'autre côté SharePoint.
> `Sites.Read.All`, qui avait été ajoutée au passage et donnait la lecture sur
> **tous** les sites de l'association, a été **retirée le 5 décembre 2026** :
> l'autorisation `write` accordée à l'étape 3 sur le seul site du back-office
> couvre aussi la lecture. L'application ne voit donc plus rien d'autre.
>
> Dans **Certificats & secrets**, un seul secret subsiste, « site Union local »
> (expiration 30/11/2028) — c'est celui que porte `MS_CLIENT_SECRET`. Le secret
> « Secret API Events », expiré le 06/10/2026, a été supprimé le même jour.

Pour mémoire, la manipulation qui a été faite :


L'application existe déjà : c'est celle qui sert à la connexion Microsoft du
site, nommée **UnionRL-Events-API**. On lui ajoute le droit d'accéder à
SharePoint.

1. <https://portal.azure.com> → **Microsoft Entra ID** → **Inscriptions
   d'applications** → **UnionRL-Events-API**.
2. **Autorisations d'API** → **Ajouter une autorisation** → **Microsoft Graph**.
3. Choisir **Autorisations d'application** (et non « déléguées » : le site écrit
   en son propre nom, pas au nom de la personne connectée).
4. Chercher **`Sites.Selected`**, le cocher, puis **Ajouter des autorisations**.
5. Cliquer **Accorder le consentement de l'administrateur pour …** et confirmer.
   La ligne doit afficher une pastille verte « Accordé pour … ».

> **Ne prenez pas `Sites.ReadWrite.All`**, qui donnerait accès à *tout* le
> SharePoint de l'association. `Sites.Selected` ne donne accès à rien par
> défaut : les droits s'accordent site par site, à l'étape 3.

À ce stade, le vérificateur doit afficher le jeton obtenu **avec
`Sites.Selected`** dans ses permissions, puis **échouer à l'étape 3 avec un
code 403**. C'est normal : la permission existe, mais aucun site ne lui a encore
été confié.

---

## Étape 3 — Confier le site à l'application ✅ *fait*

Cette étape ne se fait pas dans le portail Azure : elle n'existe que par
programmation.

**Ce qui a été utilisé ici**, et qui est la voie recommandée — un script du
dépôt, qui ne demande que de se connecter une fois dans le navigateur :

```powershell
node scripts/autoriser-site-sharepoint.mjs
```

Il affiche un code à huit caractères et une adresse
(<https://microsoft.com/devicelogin>) : ouvrir l'adresse, saisir le code, se
connecter avec le **compte administrateur** de l'association. Le script accorde
ensuite lui-même l'autorisation `write` sur le seul site du back-office, et
signale si elle existait déjà.

### Variante : Graph Explorer

**Graph Explorer**, l'outil de Microsoft, fonctionne entièrement dans le
navigateur sans rien installer. C'est la voie à suivre si le script échoue.

Ouvrir <https://developer.microsoft.com/graph/graph-explorer> et **se connecter
avec le compte administrateur** de l'association.

Régler la méthode sur **`POST`** et coller cette adresse (l'identifiant du site
y est déjà) :

```
https://graph.microsoft.com/v1.0/sites/unionrl.sharepoint.com,a5c7f6d1-346e-41dd-94a1-f3d8cd96e6f0,1f72768f-7cf1-4f02-aed9-cf04284a6fe5/permissions
```

Puis, dans l'onglet **Request body**, coller exactement ceci :

```json
{
  "roles": ["write"],
  "grantedToIdentities": [
    {
      "application": {
        "id": "5680725b-82c3-4a9b-90d8-a43a7102e4e3",
        "displayName": "UnionRL-Events-API"
      }
    }
  ]
}
```

Cliquer **Run query**. Une réponse **201 Created** confirme l'opération.

> Graph Explorer demandera probablement votre consentement pour
> `Sites.FullControl.All`. Acceptez : ce droit élevé reste dans l'outil de
> Microsoft et **n'est pas donné à l'application du site**, qui conserve le
> seul accès en écriture sur ce site précis.
>
> Variante pour les habitués de PowerShell :
> `Grant-PnPAzureADAppSitePermission` du module `PnP.PowerShell`.

Le vérificateur doit maintenant **passer de bout en bout** : jeton,
bibliothèque, écriture, relecture, suppression.

---

## Étape 4 — Reprendre le contenu existant ✅ *fait*

La bibliothèque étant vide au départ, il faut y téléverser le contenu actuel du
dépôt en respectant l'arborescence :

```
data/content/*.json        les 8 fichiers de contenu
public/media/…             photos
public/documents/…         PDF (lettres, comptes rendus d'AG)
```

```powershell
node scripts/televerser-contenu.mjs
```

480 fichiers, 126 Mo, environ quarante minutes. Le script est **reprenable** :
un fichier déjà présent à l'identique est sauté, on peut donc le relancer après
une coupure sans tout refaire. Options : `--force` réenvoie tout,
`--contenu` ne traite que `data/content`.

Le vérificateur signale lesquels des cinq fichiers de contenu principaux
manquent encore.

---

## Étape 5 — Mettre en ligne ✅ *fait*

Reporter les variables dans Vercel (**Settings → Environment Variables**) :

- `SP_SITE` — type **Config** (valeur non sensible), environnements **Production
  et Preview**
- `SP_RACINE` — **non déclarée** : Vercel refuse une variable sans valeur
  (« Enter a value »), et une variable absente est exactement équivalente à une
  variable vide (`src/lib/graph.ts` fait `process.env.SP_RACINE?.trim()`, donc
  absente comme vide renvoie à la racine de la bibliothèque). Ne pas y mettre un
  espace pour contourner le refus : ce serait indéchiffrable six mois plus tard.

`MS_CLIENT_SECRET`, `MS_CLIENT_ID` et `MS_TENANT_ID` y étaient déjà, pour la
connexion Microsoft du site : SharePoint réutilise la même application.

Le déploiement se déclenche tout seul au `git push` sur `main`. Pour redéployer
sans nouveau code : **Deployments → ⋯ → Redeploy**.

Sans `SP_SITE`, le site fonctionne sur le disque local : c'est le mode de
développement, et c'est aussi le repli si la variable est oubliée — le site
s'affiche alors avec le contenu figé du dépôt, sans jamais tomber.

---

## En cas de problème

Le vérificateur traduit les erreurs Microsoft les plus fréquentes en conseils.
Les trois rencontrées le plus souvent :

| Symptôme | Cause |
|---|---|
| `AADSTS7000215` | Secret client incorrect ou **expiré** — en créer un nouveau et mettre à jour `MS_CLIENT_SECRET` |
| Erreur **403** sur la bibliothèque | Étape 3 non faite, ou faite avec `"roles": ["read"]` au lieu de `["write"]` |
| Erreur **401** | Consentement administrateur non donné à l'étape 2 (pastille non verte) |
| Erreur **404** sur le site | `SP_SITE` mal formé — il faut un `:` entre l'hôte et `/sites/…` |
| `ECONNRESET` à la lecture | Coupure de SharePoint à l'ouverture de connexion. L'application réessaie, puis sert la version précédente ; si le message persiste, voir `SPECIFICATIONS.md` § 8.3 |
| `409 nameAlreadyExists` au téléversement | Session de téléversement laissée pendante par un envoi interrompu. Le script contourne tout seul (nom temporaire puis renommage) |

### Scripts de diagnostic

| Script | À quoi il sert |
|---|---|
| `verifier-sharepoint.mjs` | Contrôle de bout en bout : jeton, site, écriture, relecture, suppression |
| `autoriser-site-sharepoint.mjs` | Accorde à l'application l'écriture sur le site (étape 3) |
| `televerser-contenu.mjs` | Reprise du contenu du dépôt vers la bibliothèque (étape 4) |
| `lister-distant.mjs [sous-dossier] [--racine]` | Liste ce que contient réellement la bibliothèque |
| `sonder-fichier.mjs <chemin>` | Un fichier précis : présence, taille, sessions de téléversement |
| `sonder-lecture.mjs` | Lectures une par une puis en parallèle |
| `sonder-telechargement.mjs` | Compare les façons de télécharger (voir `SPECIFICATIONS.md` § 8.3) |
| `essai-relais-media.mjs [adresse]` | Dépose un témoin dans SharePoint, le demande au site, le retire : vérifie la route-relais des médias de bout en bout |
