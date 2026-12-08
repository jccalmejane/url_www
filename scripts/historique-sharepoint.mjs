// Affiche l'historique des versions d'un fichier de contenu dans SharePoint :
// quand il a été écrit, par qui, et quelle taille il faisait.
//
//   node scripts/historique-sharepoint.mjs comptes.json
//
// Sert à répondre à « depuis quand le site lit-il cette version-là ? ».
// Lecture seule.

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
  console.error(`ECHEC jeton refusé (HTTP ${rj.status})`)
  process.exit(1)
}
const jeton = (await rj.json()).access_token
const entete = { Authorization: `Bearer ${jeton}` }

const site = exiger("SP_SITE")
const rd = await appel(
  site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`,
  { headers: entete }
)
if (!rd.ok) {
  console.error(`ECHEC bibliothèque introuvable (HTTP ${rd.status})`)
  process.exit(1)
}
const drive = (await rd.json()).id

const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
const complet = racine ? `${racine}/data/content/${NOM}` : `data/content/${NOM}`
const chemin = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
const base = `https://graph.microsoft.com/v1.0/drives/${drive}/root:/${chemin}`

const meta = await appel(base, { headers: entete })
if (!meta.ok) {
  console.error(`ECHEC ${NOM} introuvable (HTTP ${meta.status})`)
  process.exit(1)
}
const m = await meta.json()
console.log(`\n  ${NOM}`)
console.log(`  Dernière écriture : ${m.lastModifiedDateTime}`)
console.log(`  Par               : ${m.lastModifiedBy?.user?.displayName ?? m.lastModifiedBy?.application?.displayName ?? "?"}`)
console.log(`  Créé le           : ${m.createdDateTime}`)
console.log(`  Taille            : ${m.size} octets`)

const vers = await appel(`${base}:/versions`, { headers: entete })
if (!vers.ok) {
  console.log(`\n  (historique indisponible — HTTP ${vers.status})`)
  process.exit(0)
}
const liste = (await vers.json()).value ?? []
console.log(`\n  ${liste.length} version(s) :`)
for (const v of liste) {
  const qui =
    v.lastModifiedBy?.user?.displayName ??
    v.lastModifiedBy?.application?.displayName ??
    "?"
  console.log(`    ${String(v.id).padEnd(6)} ${v.lastModifiedDateTime}  ${String(v.size).padStart(6)} o   ${qui}`)
}
