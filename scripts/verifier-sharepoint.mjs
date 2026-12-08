// Vérifie, étape par étape, que le stockage SharePoint est correctement
// configuré : jeton applicatif, résolution du site, écriture, relecture,
// suppression. Puis traduit les erreurs Microsoft en langage clair.
//
//   node scripts/verifier-sharepoint.mjs
//
// Volontairement autonome (aucune dépendance, aucun import de l'application) :
// il doit pouvoir diagnostiquer la configuration même si le site ne compile
// pas. Aucun secret n'est affiché, seulement sa présence et sa longueur.

import { readFile } from "node:fs/promises"
import path from "node:path"

const RACINE = process.cwd()

// ─── Lecture de .env.local ──────────────────────────────────────────────
async function chargerEnv() {
  for (const nom of [".env.local", ".env"]) {
    try {
      const brut = await readFile(path.join(RACINE, nom), "utf8")
      for (const ligne of brut.split(/\r?\n/)) {
        const m = ligne.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/)
        if (!m) continue
        let valeur = m[2].trim()
        if (/^(".*"|'.*')$/s.test(valeur)) valeur = valeur.slice(1, -1)
        if (process.env[m[1]] === undefined) process.env[m[1]] = valeur
      }
      console.log(`  (configuration lue dans ${nom})`)
    } catch {
      /* fichier absent : on continue */
    }
  }
}

// ─── Affichage ──────────────────────────────────────────────────────────
const vert = (t) => `\x1b[32m${t}\x1b[0m`
const rouge = (t) => `\x1b[31m${t}\x1b[0m`
const gras = (t) => `\x1b[1m${t}\x1b[0m`

function ok(t) {
  console.log(`  ${vert("OK")}   ${t}`)
}
function titre(t) {
  console.log(`\n${gras(t)}`)
}

function echec(t, conseils = []) {
  console.log(`  ${rouge("ECHEC")} ${t}`)
  if (conseils.length) {
    console.log("")
    console.log(`  ${gras("Que faire :")}`)
    for (const c of conseils) console.log(`    • ${c}`)
  }
  console.log("")
  process.exit(1)
}

// Traduit les codes d'erreur Microsoft les plus fréquents en conseils utiles.
function conseillerSurErreur(texte, statut) {
  if (texte.includes("AADSTS7000215")) {
    return [
      "Le secret client est incorrect ou a expiré.",
      "Portail Azure → Microsoft Entra ID → Inscriptions d'applications → votre application → Certificats et secrets.",
      "Créez un nouveau secret, copiez la VALEUR (pas l'identifiant), et remplacez MS_CLIENT_SECRET.",
    ]
  }
  if (texte.includes("AADSTS700016") || texte.includes("AADSTS70001")) {
    return [
      "L'application n'est pas trouvée dans ce locataire : MS_CLIENT_ID ou MS_TENANT_ID ne correspond pas.",
      "Relevez les deux valeurs sur la page Vue d'ensemble de l'inscription d'application.",
    ]
  }
  if (texte.includes("AADSTS900023") || texte.includes("AADSTS90002")) {
    return [
      "Le locataire indiqué dans MS_TENANT_ID est introuvable.",
      "Utilisez l'identifiant de l'annuaire (un GUID), visible sur la page Vue d'ensemble d'Entra ID.",
    ]
  }
  if (statut === 403) {
    return [
      "Le jeton est valide mais l'application n'a pas le droit d'accéder à CE site.",
      "La permission Sites.Selected doit être accordée site par site : il reste l'étape d'autorisation du site.",
      "C'est l'étape 5 du guide — demandez-la moi si vous ne l'avez pas encore faite.",
    ]
  }
  if (statut === 401) {
    return [
      "Permission applicative absente ou consentement administrateur non donné.",
      "Entra ID → votre application → Autorisations d'API : Sites.Selected doit être présente,",
      "de type Application (pas Déléguée), avec la mention « Accordé pour … » en vert.",
    ]
  }
  if (statut === 404) {
    return [
      "Le site SharePoint n'a pas été trouvé : SP_SITE est probablement mal formé.",
      'Format attendu : "votrelocataire.sharepoint.com:/sites/NomDuSite"',
      "Le nom du site est le segment qui suit /sites/ dans l'adresse de votre SharePoint.",
    ]
  }
  return []
}

// ─── Étape 1 : la configuration est-elle là ? ───────────────────────────
function verifierVariables() {
  titre("1. Variables de configuration")

  const requises = ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET", "SP_SITE"]
  const manquantes = requises.filter((v) => !process.env[v]?.trim())

  if (manquantes.length) {
    echec(`variables absentes : ${manquantes.join(", ")}`, [
      "Ajoutez-les dans .env.local à la racine du projet (une par ligne, NOM=valeur).",
      "MS_TENANT_ID, MS_CLIENT_ID et MS_CLIENT_SECRET sont ceux de la connexion Microsoft déjà en place.",
      'SP_SITE est nouveau, au format "votrelocataire.sharepoint.com:/sites/NomDuSite".',
    ])
  }

  for (const v of requises) {
    const valeur = process.env[v].trim()
    // Le secret n'est jamais affiché : seulement sa longueur.
    const apercu = v === "MS_CLIENT_SECRET" ? `présent (${valeur.length} caractères)` : valeur
    ok(`${v} = ${apercu}`)
  }

  const racine = process.env.SP_RACINE?.trim()
  console.log(
    racine
      ? `  ${vert("OK")}   SP_RACINE = ${racine} (tout sera rangé dans ce sous-dossier)`
      : "  —    SP_RACINE non définie : les fichiers iront à la racine de la bibliothèque"
  )

  const site = process.env.SP_SITE.trim()
  if (!site.includes(":")) {
    console.log("")
    console.log(
      "  Attention : SP_SITE ne contient pas de deux-points. Le format lisible est"
    )
    console.log('  "votrelocataire.sharepoint.com:/sites/NomDuSite".')
  }
}

// ─── Étape 2 : le jeton applicatif ──────────────────────────────────────
async function obtenirJeton() {
  titre("2. Jeton applicatif (client credentials)")

  const res = await fetch(
    `https://login.microsoftonline.com/${process.env.MS_TENANT_ID.trim()}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.MS_CLIENT_ID.trim(),
        client_secret: process.env.MS_CLIENT_SECRET.trim(),
        grant_type: "client_credentials",
        scope: "https://graph.microsoft.com/.default",
      }),
    }
  )

  const texte = await res.text()
  if (!res.ok) {
    echec(`Microsoft a refusé le jeton (HTTP ${res.status})`, [
      ...conseillerSurErreur(texte, res.status),
      `Réponse brute : ${texte.slice(0, 300)}`,
    ])
  }

  const data = JSON.parse(texte)
  ok(`jeton obtenu, valable ${Math.round(data.expires_in / 60)} minutes`)

  // Les rôles portés par le jeton disent si la permission a bien été accordée.
  try {
    const charge = JSON.parse(
      Buffer.from(data.access_token.split(".")[1], "base64url").toString("utf8")
    )
    const roles = charge.roles ?? []
    if (roles.length === 0) {
      console.log(
        `  ${rouge("!")}    le jeton ne porte AUCUNE permission applicative :`
      )
      console.log("        le consentement administrateur n'a pas été donné (étape 4 du guide).")
    } else {
      ok(`permissions portées par le jeton : ${roles.join(", ")}`)
      if (!roles.some((r) => r.startsWith("Sites."))) {
        console.log(
          `  ${rouge("!")}    aucune permission Sites.* : l'accès SharePoint va échouer.`
        )
      }
    }
  } catch {
    /* lecture du jeton facultative */
  }

  return data.access_token
}

// ─── Étape 3 : le site et sa bibliothèque ───────────────────────────────
async function resoudreBibliotheque(jeton) {
  titre("3. Site SharePoint et bibliothèque de documents")

  const site = process.env.SP_SITE.trim()
  const cible = site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`

  const res = await fetch(cible, { headers: { Authorization: `Bearer ${jeton}` } })
  const texte = await res.text()

  if (!res.ok) {
    echec(`bibliothèque inaccessible (HTTP ${res.status})`, [
      ...conseillerSurErreur(texte, res.status),
      `Réponse brute : ${texte.slice(0, 300)}`,
    ])
  }

  const drive = JSON.parse(texte)
  ok(`bibliothèque « ${drive.name} »`)
  ok(`adresse : ${drive.webUrl}`)
  return drive.id
}

// ─── Étape 4 : écrire, relire, supprimer ────────────────────────────────
async function essaiEcriture(jeton, driveId) {
  titre("4. Écriture, relecture et suppression d'un fichier d'essai")

  const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
  const relatif = `.diagnostic/essai-${Date.now()}.txt`
  const chemin = (racine ? `${racine}/${relatif}` : relatif)
    .split("/")
    .map(encodeURIComponent)
    .join("/")

  const base = `https://graph.microsoft.com/v1.0/drives/${driveId}/root:/${chemin}`
  const message = `Essai d'ecriture du site Union — ${new Date().toISOString()}\n`

  const ecriture = await fetch(`${base}:/content`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "text/plain" },
    body: message,
  })
  if (!ecriture.ok) {
    const texte = await ecriture.text()
    echec(`écriture refusée (HTTP ${ecriture.status})`, [
      ...conseillerSurErreur(texte, ecriture.status),
      "Si la lecture fonctionne mais pas l'écriture, l'autorisation du site a sans doute",
      "été donnée en lecture seule (role « read ») au lieu de « write ».",
      `Réponse brute : ${texte.slice(0, 300)}`,
    ])
  }
  ok(`fichier écrit : ${relatif}`)

  // ⚠️ La redirection de Graph est suivie par `fetch` LUI-MÊME. Ne pas la
  // suivre à la main, ne pas passer par @microsoft.graph.downloadUrl : cette
  // adresse exige au contraire que l'en-tête Authorization soit retiré, ce que
  // `fetch` fait de lui-même en changeant d'origine. Mesuré dans
  // SPECIFICATIONS.md § 8.3 : 0 échec sur 10, contre 1 sur 10 à la main.
  //
  // Les coupures viennent de l'OUVERTURE de connexion vers l'hôte de
  // téléchargement, pas de l'authentification. L'échec est immédiat, et une
  // requête relancée aussitôt derrière réutilise la connexion en cours
  // d'ouverture et aboutit — même reprise sans attente que `lireFichier`.
  let lecture = null
  let coupures = 0
  for (let essai = 1; essai <= 4 && !lecture; essai++) {
    try {
      lecture = await fetch(`${base}:/content`, {
        headers: { Authorization: `Bearer ${jeton}` },
      })
    } catch (e) {
      coupures++
      if (essai === 4) {
        echec(`relecture interrompue (${e.cause?.code ?? e.message})`, [
          "La connexion a été coupée 4 fois de suite à son ouverture.",
          "Vérifiez un proxy ou un antivirus qui inspecterait le trafic TLS,",
          "ou une coupure réseau si l'erreur touche aussi les étapes précédentes.",
        ])
      }
    }
  }
  if (coupures > 0) {
    console.log(
      `  ${vert("OK")}   lecture rétablie après ${coupures} connexion(s) coupée(s) à l'ouverture`
    )
  }
  if (!lecture.ok) echec(`relecture impossible (HTTP ${lecture.status})`)
  const relu = await lecture.text()
  if (relu !== message) echec("le contenu relu ne correspond pas à ce qui a été écrit")
  ok("relecture conforme")

  const suppression = await fetch(base, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${jeton}` },
  })
  if (!suppression.ok && suppression.status !== 404) {
    console.log(
      `  ${rouge("!")}    le fichier d'essai n'a pas pu être supprimé (HTTP ${suppression.status})`
    )
    console.log(`        retirez-le à la main : ${relatif}`)
  } else {
    ok("fichier d'essai supprimé")
  }
}

// ─── Étape 5 : les contenus du site sont-ils en place ? ─────────────────
async function verifierContenus(jeton, driveId) {
  titre("5. Fichiers de contenu présents dans la bibliothèque")

  const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
  const attendus = [
    "activities.json",
    "events.json",
    "newsletters.json",
    "publications.json",
    "comptes-rendus.json",
  ]

  let presents = 0
  for (const nom of attendus) {
    const relatif = `data/content/${nom}`
    const chemin = (racine ? `${racine}/${relatif}` : relatif)
      .split("/")
      .map(encodeURIComponent)
      .join("/")
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/drives/${driveId}/root:/${chemin}`,
      { headers: { Authorization: `Bearer ${jeton}` } }
    )
    if (res.ok) {
      const item = await res.json()
      ok(`${relatif} (${Math.round(item.size / 1024)} Ko)`)
      presents++
    } else {
      console.log(`  —    ${relatif} absent`)
    }
  }

  if (presents === 0) {
    console.log("")
    console.log("  Aucun contenu dans la bibliothèque : il reste à y téléverser")
    console.log("  le contenu actuel du dépôt (étape de reprise du guide).")
  } else if (presents < attendus.length) {
    console.log("")
    console.log(`  ${presents} fichier(s) sur ${attendus.length}. Les absents seront créés`)
    console.log("  à la première modification, mais le site peut échouer avant.")
  }
}

// ─── Déroulé ────────────────────────────────────────────────────────────
console.log(gras("\nVérification du stockage SharePoint du site de l'Union"))
// Filet de sécurité : une coupure réseau doit donner un message lisible,
// et non une trace d'exception Node.
try {
  await chargerEnv()
  verifierVariables()
  const jeton = await obtenirJeton()
  const driveId = await resoudreBibliotheque(jeton)
  await essaiEcriture(jeton, driveId)
  await verifierContenus(jeton, driveId)
} catch (e) {
  const code = e?.cause?.cause?.code ?? e?.cause?.code ?? ""
  echec(`interruption inattendue — ${e?.message ?? e}${code ? ` (${code})` : ""}`, [
    "Vérifiez la connexion réseau, puis relancez.",
    "Si l'erreur persiste au même endroit, elle est structurelle et non passagère.",
  ])
}

console.log(`\n${vert(gras("Le stockage SharePoint est opérationnel."))}\n`)
