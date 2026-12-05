// Compare les deux formes d'adresse Graph pour un même fichier, et cherche
// le fichier dans toute la bibliothèque — pour comprendre où les JSON de
// contenu ont réellement été écrits.
import { readFile } from "node:fs/promises"
import path from "node:path"

const RACINE = process.cwd()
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
  } catch {}
}

const t = await fetch(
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
).then((r) => r.json())
const auth = { Authorization: `Bearer ${t.access_token}` }

const site = process.env.SP_SITE.trim()
const drive = await fetch(
  site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`,
  { headers: auth }
).then((r) => r.json())

const D = `https://graph.microsoft.com/v1.0/drives/${drive.id}`
const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
const relatif = "data/content/activities.json"
const complet = racine ? `${racine}/${relatif}` : relatif
const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")

// Forme utilisée par le script de téléversement : deux-points de fermeture
// SANS suffixe, suivi de la requête.
const avecDeuxPoints = `${D}/root:/${encode}:?$select=name,size,parentReference`
// Forme utilisée par l'application : sans deux-points de fermeture.
const sansDeuxPoints = `${D}/root:/${encode}?$select=name,size,parentReference`

for (const [etiquette, url] of [
  ["avec « : » final (script de téléversement)", avecDeuxPoints],
  ["sans « : » final (application)", sansDeuxPoints],
]) {
  const res = await fetch(url, { headers: auth })
  console.log(`\n${etiquette} : HTTP ${res.status}`)
  const txt = await res.text()
  console.log(`  ${txt.slice(0, 400)}`)
}

// Recherche dans toute la bibliothèque
const recherche = await fetch(`${D}/root/search(q='activities.json')`, {
  headers: auth,
})
console.log(`\nrecherche "activities.json" : HTTP ${recherche.status}`)
if (recherche.ok) {
  const { value } = await recherche.json()
  if (value.length === 0) console.log("  aucun résultat")
  for (const e of value) {
    console.log(`  nom      : ${e.name} (${e.size} o)`)
    console.log(`  dossier  : ${e.parentReference?.path ?? "(inconnu)"}`)
    console.log(`  adresse  : ${e.webUrl ?? "(inconnue)"}`)
  }
} else {
  console.log(`  ${(await recherche.text()).slice(0, 300)}`)
}
console.log()
