// Compare, fichier par fichier, la copie du dépôt (data/content/) et celle de
// SharePoint — celle que le site en ligne lit réellement.
//
//   node scripts/comparer-contenu-sharepoint.mjs
//
// Les deux divergent silencieusement dès qu'on modifie un JSON à la main dans
// le dépôt : le site ne le verra jamais. Le 8 décembre 2026, neuf comptes
// d'administrateurs n'existaient que dans le dépôt et personne ne pouvait se
// connecter au site en ligne. Ce contrôle est là pour que ça se voie.
//
// Lecture seule. Pour réaligner : scripts/pousser-contenu-sharepoint.mjs

import { readFile, readdir } from "node:fs/promises"
import path from "node:path"
import dns from "node:dns"

dns.setDefaultResultOrder("ipv4first")

const RACINE = process.cwd()
const CONTENU = path.join(RACINE, "data", "content")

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

/** Nombre d'entrées, quand le fichier est une liste. */
function taille(v) {
  if (Array.isArray(v)) return `${v.length} entrée(s)`
  if (v && typeof v === "object") return `${Object.keys(v).length} clé(s)`
  return "—"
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
const racineSp = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")

function adresse(nom) {
  const complet = racineSp ? `${racineSp}/data/content/${nom}` : `data/content/${nom}`
  const chemin = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
  return `https://graph.microsoft.com/v1.0/drives/${drive}/root:/${chemin}`
}

const fichiers = (await readdir(CONTENU)).filter((f) => f.endsWith(".json")).sort()
console.log(`\n  ${fichiers.length} fichier(s) de contenu\n`)

let divergences = 0
for (const nom of fichiers) {
  const local = JSON.parse(await readFile(path.join(CONTENU, nom), "utf8"))
  const res = await appel(`${adresse(nom)}:/content`, { headers: entete })
  if (!res.ok) {
    divergences++
    console.log(`  ✗ ${nom.padEnd(28)} ABSENT de SharePoint (HTTP ${res.status}) — dépôt : ${taille(local)}`)
    console.log(`      → le site sert la copie du dépôt en repli ; une écriture depuis l'admin la créera`)
    continue
  }
  let enLigne
  try {
    enLigne = JSON.parse(await res.text())
  } catch {
    divergences++
    console.log(`  ✗ ${nom.padEnd(28)} ILLISIBLE dans SharePoint`)
    continue
  }
  const pareil = JSON.stringify(local) === JSON.stringify(enLigne)
  if (pareil) {
    console.log(`  ✓ ${nom.padEnd(28)} identique (${taille(local)})`)
  } else {
    divergences++
    const meta = await appel(adresse(nom), { headers: entete })
    const quand = meta.ok ? (await meta.json()).lastModifiedDateTime : "?"
    console.log(`  ✗ ${nom.padEnd(28)} DIVERGENT`)
    console.log(`      dépôt      : ${taille(local)}`)
    console.log(`      en ligne   : ${taille(enLigne)}  (écrit le ${quand})`)
  }
}

console.log(
  divergences === 0
    ? `\n  Tout concorde : le site en ligne lit bien ce que contient le dépôt.\n`
    : `\n  ${divergences} divergence(s). Ce que voit le site est la colonne « en ligne ».\n` +
        `  Réaligner un fichier : node scripts/pousser-contenu-sharepoint.mjs <fichier> --ecrire\n`
)
