// Affiche un fichier de contenu tel qu'il est RÉELLEMENT dans SharePoint,
// c'est-à-dire tel que le site en ligne le lit. Lecture seule.
//
//   node scripts/voir-contenu-sharepoint.mjs comptes.json
//
// Utile quand le site ne se comporte pas comme le laisse croire la copie du
// dépôt : les deux peuvent diverger, c'est SharePoint qui fait foi en ligne.

import { readFile } from "node:fs/promises"
import path from "node:path"
import dns from "node:dns"

dns.setDefaultResultOrder("ipv4first")

const RACINE = process.cwd()
const NOM = process.argv[2] ?? "comptes.json"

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
      await new Promise((r) => setTimeout(r, 1200 * i))
    }
  }
}

function exiger(nom) {
  const v = process.env[nom]?.trim()
  if (!v) {
    console.error(`ECHEC ${nom} n'est pas définie`)
    process.exit(1)
  }
  return v
}

await chargerEnv()

const res = await appel(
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
if (!res.ok) {
  console.error(`ECHEC jeton refusé (HTTP ${res.status})`)
  process.exit(1)
}
const jeton = (await res.json()).access_token

const site = exiger("SP_SITE")
const rd = await appel(
  site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`,
  { headers: { Authorization: `Bearer ${jeton}` } }
)
if (!rd.ok) {
  console.error(`ECHEC bibliothèque introuvable (HTTP ${rd.status})`)
  process.exit(1)
}
const drive = (await rd.json()).id

const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
const complet = racine ? `${racine}/data/content/${NOM}` : `data/content/${NOM}`
const chemin = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")

const lecture = await appel(
  `https://graph.microsoft.com/v1.0/drives/${drive}/root:/${chemin}:/content`,
  { headers: { Authorization: `Bearer ${jeton}` } }
)
if (!lecture.ok) {
  console.error(`ECHEC lecture de ${NOM} (HTTP ${lecture.status})`)
  process.exit(1)
}
console.log(await lecture.text())
