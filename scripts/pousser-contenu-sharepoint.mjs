// Téléverse un fichier de contenu du dépôt vers SharePoint, c'est-à-dire vers
// ce que le site en ligne lit réellement.
//
//   node scripts/pousser-contenu-sharepoint.mjs comptes.json            (simulation)
//   node scripts/pousser-contenu-sharepoint.mjs comptes.json --ecrire    (applique)
//
// La copie du dépôt (data/content/) et celle de SharePoint peuvent diverger :
// l'administration écrit dans SharePoint, le dépôt ne suit pas tout seul. Ce
// script sert à réaligner SharePoint sur le dépôt quand c'est le dépôt qui a
// raison — par exemple après avoir préparé la liste des comptes à la main.
//
// Toujours : sauvegarde de l'état SharePoint avant écriture, puis relecture.

import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import dns from "node:dns"

dns.setDefaultResultOrder("ipv4first")

const RACINE = process.cwd()
const NOM = process.argv[2]
const ECRIRE = process.argv.includes("--ecrire")

if (!NOM || NOM.startsWith("--")) {
  console.error("Usage : node scripts/pousser-contenu-sharepoint.mjs <fichier.json> [--ecrire]")
  process.exit(1)
}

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
      /* fichier absent */
    }
  }
}

async function appel(url, init, essais = 8) {
  for (let i = 1; ; i++) {
    try {
      return await fetch(url, init)
    } catch (e) {
      if (i >= essais) throw e
      console.log(`  (essai ${i} coupé : ${e.cause?.code ?? e.message} — on réessaie)`)
      await new Promise((r) => setTimeout(r, 1200 * i))
    }
  }
}

function exiger(nom) {
  const v = process.env[nom]?.trim()
  if (!v) {
    console.error(`  ECHEC  ${nom} n'est pas définie`)
    process.exit(1)
  }
  return v
}

await chargerEnv()

// ─── Le fichier du dépôt, celui qu'on veut mettre en ligne ──────────────
const cheminLocal = path.join(RACINE, "data", "content", NOM)
const contenuLocal = JSON.parse(await readFile(cheminLocal, "utf8"))
console.log(`  Fichier du dépôt : ${cheminLocal}`)
console.log(`  ${Array.isArray(contenuLocal) ? contenuLocal.length + " entrée(s)" : "objet"}`)

// ─── Connexion ──────────────────────────────────────────────────────────
const rj = await appel(
  `https://login.microsoftonline.com/${exiger("MS_TENANT_ID")}/oauth2/v2.0/token`,
  {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: exiger("MS_CLIENT_ID"),
      client_secret: exiger("MS_CLIENT_SECRET"),
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    }),
  }
)
if (!rj.ok) {
  console.error(`  ECHEC  jeton refusé (HTTP ${rj.status})`)
  process.exit(1)
}
const jeton = (await rj.json()).access_token

const site = exiger("SP_SITE")
const rd = await appel(
  site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`,
  { headers: { Authorization: `Bearer ${jeton}` } }
)
if (!rd.ok) {
  console.error(`  ECHEC  bibliothèque introuvable (HTTP ${rd.status})`)
  process.exit(1)
}
const drive = (await rd.json()).id

const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
const complet = racine ? `${racine}/data/content/${NOM}` : `data/content/${NOM}`
const chemin = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
const base = `https://graph.microsoft.com/v1.0/drives/${drive}/root:/${chemin}`

// ─── Sauvegarde de l'état actuel en ligne ───────────────────────────────
const avant = await appel(`${base}:/content`, { headers: { Authorization: `Bearer ${jeton}` } })
if (avant.ok) {
  const texte = await avant.text()
  const sauvegarde = path.join(RACINE, `${NOM.replace(/\.json$/, "")}-sharepoint-avant.json`)
  await writeFile(sauvegarde, texte, "utf8")
  let enLigne
  try {
    enLigne = JSON.parse(texte)
  } catch {
    enLigne = null
  }
  console.log(
    `  En ligne actuellement : ${Array.isArray(enLigne) ? enLigne.length + " entrée(s)" : "illisible"}`
  )
  console.log(`  Sauvegarde : ${sauvegarde}`)
} else {
  console.log(`  (aucune version en ligne — HTTP ${avant.status})`)
}

if (!ECRIRE) {
  console.log("\n  Simulation. Relancez avec --ecrire pour appliquer.")
  process.exit(0)
}

// ─── Écriture, puis relecture de contrôle ───────────────────────────────
const ecriture = await appel(`${base}:/content`, {
  method: "PUT",
  headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
  body: JSON.stringify(contenuLocal, null, 2) + "\n",
})
if (!ecriture.ok) {
  console.error(`  ECHEC  écriture (HTTP ${ecriture.status}) ${await ecriture.text()}`)
  process.exit(1)
}

const relecture = await appel(`${base}:/content`, {
  headers: { Authorization: `Bearer ${jeton}` },
})
const apres = JSON.parse(await relecture.text())
const attendu = JSON.stringify(contenuLocal)
const obtenu = JSON.stringify(apres)
console.log(
  obtenu === attendu
    ? `  OK     ${NOM} en ligne, identique au dépôt (${Array.isArray(apres) ? apres.length + " entrée(s)" : "objet"})`
    : `  ECHEC  la relecture ne correspond pas au fichier envoyé`
)
if (obtenu !== attendu) process.exit(1)
