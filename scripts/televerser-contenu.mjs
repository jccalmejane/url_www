// Téléverse le contenu du dépôt dans la bibliothèque SharePoint, en
// reproduisant l'arborescence (data/content/… et public/…).
//
//   node scripts/televerser-contenu.mjs            reprend là où il en est
//   node scripts/televerser-contenu.mjs --force    réenvoie tout
//   node scripts/televerser-contenu.mjs --contenu  seulement data/content
//
// REPRENABLE : un fichier déjà présent à l'identique (même taille) est sauté.
// Le script peut donc être relancé après une coupure sans tout refaire.
//
// Autonome par choix : il ne dépend pas du code de l'application, pour rester
// utilisable même si celle-ci ne compile pas.

import { readFile, readdir, stat } from "node:fs/promises"
import path from "node:path"

const RACINE = process.cwd()
const TRANCHE = 5 * 320 * 1024 // multiple de 320 Kio exigé par Graph
const LIMITE_PUT = 4 * 1024 * 1024
const ESSAIS = 3

const vert = (t) => `\x1b[32m${t}\x1b[0m`
const rouge = (t) => `\x1b[31m${t}\x1b[0m`
const gris = (t) => `\x1b[90m${t}\x1b[0m`
const gras = (t) => `\x1b[1m${t}\x1b[0m`

const options = new Set(process.argv.slice(2))
const FORCER = options.has("--force")
const CONTENU_SEUL = options.has("--contenu")

// ─── Configuration ──────────────────────────────────────────────────────
async function chargerEnv() {
  for (const nom of [".env.local", ".env"]) {
    try {
      const brut = await readFile(path.join(RACINE, nom), "utf8")
      for (const ligne of brut.split(/\r?\n/)) {
        const m = ligne.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/)
        if (!m) continue
        let v = m[2].trim()
        if (/^(".*"|'.*')$/s.test(v)) v = v.slice(1, -1)
        if (process.env[m[1]] === undefined) process.env[m[1]] = v
      }
    } catch {
      /* fichier absent */
    }
  }
}

function arreter(message) {
  console.log(`\n  ${rouge("ECHEC")} ${message}\n`)
  process.exit(1)
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

// ─── Jeton, renouvelé avant expiration ──────────────────────────────────
let jetonCache = null

async function jeton() {
  if (jetonCache && Date.now() < jetonCache.expire) return jetonCache.valeur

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
  if (!res.ok) arreter(`jeton refusé (HTTP ${res.status}) : ${(await res.text()).slice(0, 300)}`)

  const data = await res.json()
  jetonCache = {
    valeur: data.access_token,
    expire: Date.now() + (data.expires_in - 300) * 1000, // 5 min de marge
  }
  return jetonCache.valeur
}

async function appeler(url, init = {}) {
  const j = await jeton()
  return fetch(url, {
    ...init,
    headers: { ...(init.headers ?? {}), Authorization: `Bearer ${j}` },
  })
}

// ─── Types MIME ─────────────────────────────────────────────────────────
const TYPES = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  gif: "image/gif", svg: "image/svg+xml", avif: "image/avif",
  pdf: "application/pdf", json: "application/json", txt: "text/plain",
  mp4: "video/mp4", webm: "video/webm", ico: "image/x-icon",
}
const typeMime = (f) => TYPES[f.toLowerCase().split(".").pop()] ?? "application/octet-stream"

// ─── Chemin distant ─────────────────────────────────────────────────────
// Lu à l'appel, et non au chargement du module : chargerEnv() n'a pas encore
// été exécuté à ce moment-là, et la racine serait silencieusement ignorée.
function racineDistante() {
  return process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
}

function urlItem(relatif, suffixe = "") {
  const racine = racineDistante()
  const complet = racine ? `${racine}/${relatif}` : relatif
  const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
  return `https://graph.microsoft.com/v1.0/drives/${driveId}/root:/${encode}:${suffixe}`
}

// ─── Parcours local ─────────────────────────────────────────────────────
async function lister(dossier, prefixe) {
  const resultat = []
  let entrees
  try {
    entrees = await readdir(path.join(RACINE, dossier), { withFileTypes: true })
  } catch {
    return resultat
  }
  for (const e of entrees) {
    const relatif = `${prefixe}/${e.name}`
    if (e.isDirectory()) {
      resultat.push(...(await lister(path.join(dossier, e.name), relatif)))
    } else if (e.isFile()) {
      const info = await stat(path.join(RACINE, dossier, e.name))
      resultat.push({ relatif, local: path.join(RACINE, dossier, e.name), taille: info.size })
    }
  }
  return resultat
}

// ─── Envoi d'un fichier ─────────────────────────────────────────────────

// Ouvre une session de téléversement. Si une session pendante, laissée par un
// envoi interrompu, réserve encore le nom (409 nameAlreadyExists), on envoie
// sous un nom temporaire et le fichier sera renommé à la fin : c'est la seule
// issue, Graph garde ces sessions plusieurs heures et leur URL est perdue.
async function ouvrirSession(relatif) {
  const corps = JSON.stringify({
    item: { "@microsoft.graph.conflictBehavior": "replace" },
  })
  const entetes = { "Content-Type": "application/json" }

  const ouverture = await appeler(urlItem(relatif, "/createUploadSession"), {
    method: "POST",
    headers: entetes,
    body: corps,
  })
  if (ouverture.ok) {
    return { uploadUrl: (await ouverture.json()).uploadUrl, temporaire: null }
  }

  const detail = (await ouverture.text()).slice(0, 200)
  if (ouverture.status !== 409) {
    throw new Error(`session refusée HTTP ${ouverture.status} ${detail}`)
  }

  const temporaire = `${relatif}.part-${Date.now()}`
  const secours = await appeler(urlItem(temporaire, "/createUploadSession"), {
    method: "POST",
    headers: entetes,
    body: corps,
  })
  if (!secours.ok) {
    throw new Error(
      `session refusée même sous nom temporaire HTTP ${secours.status} ${(await secours.text()).slice(0, 200)}`
    )
  }
  return { uploadUrl: (await secours.json()).uploadUrl, temporaire }
}

// Envoi d'une tranche, avec reprise : les coupures de connexion
// (ECONNRESET) sont fréquentes sur les gros fichiers.
async function envoyerTranche(uploadUrl, morceau, debut, fin, total) {
  let derniere = null
  for (let essai = 1; essai <= ESSAIS; essai++) {
    try {
      // Content-Length est un en-tête interdit dans fetch : Node le calcule.
      const res = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Range": `bytes ${debut}-${fin - 1}/${total}` },
        body: new Uint8Array(morceau),
      })
      if (res.ok) return res
      derniere = new Error(
        `tranche ${debut} refusée HTTP ${res.status} ${(await res.text()).slice(0, 200)}`
      )
      // 4xx autre que 429 : inutile d'insister.
      if (res.status >= 400 && res.status < 500 && res.status !== 429) throw derniere
    } catch (e) {
      derniere = e
    }
    if (essai < ESSAIS) await pause(2000 * essai)
  }
  throw derniere
}

async function envoyer(fichier) {
  const contenu = await readFile(fichier.local)
  const type = typeMime(fichier.relatif)

  if (contenu.length <= LIMITE_PUT) {
    const res = await appeler(urlItem(fichier.relatif, "/content"), {
      method: "PUT",
      headers: { "Content-Type": type },
      body: new Uint8Array(contenu),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)
    return
  }

  const { uploadUrl, temporaire } = await ouvrirSession(fichier.relatif)

  // La dernière tranche renvoie la fiche du fichier créé (avec son id).
  let cree = null
  for (let debut = 0; debut < contenu.length; debut += TRANCHE) {
    const fin = Math.min(debut + TRANCHE, contenu.length)
    const res = await envoyerTranche(
      uploadUrl,
      contenu.subarray(debut, fin),
      debut,
      fin,
      contenu.length
    )
    if (res.status === 200 || res.status === 201) cree = await res.json()
  }

  if (!temporaire) return

  // Renommage vers le nom définitif.
  const nomFinal = fichier.relatif.split("/").pop()
  if (!cree?.id) throw new Error("identifiant du fichier temporaire introuvable")
  const item = `https://graph.microsoft.com/v1.0/drives/${driveId}/items/${cree.id}`

  const renommage = await appeler(item, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: nomFinal,
      "@microsoft.graph.conflictBehavior": "replace",
    }),
  })
  if (!renommage.ok) {
    const detail = (await renommage.text()).slice(0, 200)
    // Ne pas laisser traîner le fichier temporaire.
    await appeler(item, { method: "DELETE" }).catch(() => {})
    throw new Error(`renommage refusé HTTP ${renommage.status} ${detail}`)
  }
}

// ─── Déroulé ────────────────────────────────────────────────────────────
await chargerEnv()

for (const v of ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET", "SP_SITE"]) {
  if (!process.env[v]?.trim()) arreter(`${v} absent de .env.local`)
}

console.log(gras("\nTéléversement du contenu vers SharePoint"))
if (FORCER) console.log(gris("  mode --force : tout est réenvoyé"))

const site = process.env.SP_SITE.trim()
const driveRes = await appeler(
  site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`
)
if (!driveRes.ok) arreter(`bibliothèque inaccessible (HTTP ${driveRes.status})`)
const driveId = (await driveRes.json()).id
console.log(gris(`  bibliothèque résolue`))

const sources = CONTENU_SEUL
  ? [["data/content", "data/content"]]
  : [
      ["data/content", "data/content"],
      ["public/media", "public/media"],
      ["public/documents", "public/documents"],
    ]

let fichiers = []
for (const [dossier, prefixe] of sources) {
  fichiers.push(...(await lister(dossier, prefixe)))
}
fichiers.sort((a, b) => a.relatif.localeCompare(b.relatif))

const total = fichiers.reduce((s, f) => s + f.taille, 0)
console.log(
  `  ${fichiers.length} fichiers, ${(total / 1024 / 1024).toFixed(1)} Mo à examiner\n`
)

let envoyes = 0
let sautes = 0
let echecs = 0
let octetsEnvoyes = 0
const problemes = []

for (const [i, f] of fichiers.entries()) {
  const compteur = gris(`[${String(i + 1).padStart(3)}/${fichiers.length}]`)
  const taille = `${(f.taille / 1024).toFixed(0).padStart(6)} Ko`

  // Déjà présent à l'identique ?
  if (!FORCER) {
    try {
      const res = await appeler(`${urlItem(f.relatif)}?$select=size`)
      if (res.ok) {
        const item = await res.json()
        if (item.size === f.taille) {
          sautes++
          console.log(`${compteur} ${gris("=")} ${taille}  ${gris(f.relatif)}`)
          continue
        }
      }
    } catch {
      /* on tentera l'envoi */
    }
  }

  let erreur = null
  for (let essai = 1; essai <= ESSAIS; essai++) {
    try {
      await envoyer(f)
      erreur = null
      break
    } catch (e) {
      erreur = e
      if (essai < ESSAIS) await pause(1500 * essai)
    }
  }

  if (erreur) {
    echecs++
    const message = String(erreur.message).slice(0, 160)
    problemes.push({ relatif: f.relatif, message })
    console.log(`${compteur} ${rouge("x")} ${taille}  ${f.relatif}`)
    console.log(`              ${gris(message)}`)
  } else {
    envoyes++
    octetsEnvoyes += f.taille
    console.log(`${compteur} ${vert("+")} ${taille}  ${f.relatif}`)
  }
}

console.log(`\n${gras("Bilan")}`)
console.log(`  envoyés   : ${envoyes} (${(octetsEnvoyes / 1024 / 1024).toFixed(1)} Mo)`)
console.log(`  déjà là   : ${sautes}`)
console.log(`  en échec  : ${echecs}`)

if (problemes.length) {
  console.log(`\n${rouge("Fichiers en échec :")}`)
  for (const p of problemes) console.log(`  ${p.relatif}\n     ${gris(p.message)}`)
  console.log(`\n  Relancez le script : il reprendra uniquement ce qui manque.`)
  process.exit(1)
}

console.log(`\n${vert(gras("  Contenu téléversé."))}`)
console.log(`  Contrôle : node scripts/verifier-sharepoint.mjs\n`)
