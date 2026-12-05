// Liste le contenu d'un dossier de la bibliothèque SharePoint, et teste la
// lecture de /content d'un fichier précis — pour comparer ce que voit le
// script de téléversement et ce que voit l'application.
//
//   node scripts/lister-distant.mjs                     racine de SP_RACINE
//   node scripts/lister-distant.mjs data/content        un sous-dossier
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
console.log(`\nSP_SITE   = ${site}`)
console.log(`SP_RACINE = ${JSON.stringify(process.env.SP_RACINE)}`)
console.log(`drive     = ${drive.id}`)

// --racine : ignorer SP_RACINE et partir de la racine de la bibliothèque.
const depuisRacine = process.argv.includes("--racine")
const racine = depuisRacine
  ? ""
  : process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
const sous = process.argv.filter((a) => !a.startsWith("--"))[2] ?? ""
const complet = [racine, sous].filter(Boolean).join("/")
const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")

const url = encode
  ? `https://graph.microsoft.com/v1.0/drives/${drive.id}/root:/${encode}:/children?$select=name,size,folder&$top=200`
  : `https://graph.microsoft.com/v1.0/drives/${drive.id}/root/children?$select=name,size,folder&$top=200`

const res = await fetch(url, { headers: auth })
console.log(`\nenfants de "${complet || "(racine du drive)"}" : HTTP ${res.status}`)
if (res.ok) {
  const { value } = await res.json()
  for (const e of value) {
    console.log(`  ${e.folder ? "[dossier]" : "         "} ${e.name}${e.folder ? "" : ` (${e.size} o)`}`)
  }
} else {
  console.log(`  ${(await res.text()).slice(0, 400)}`)
}
console.log()
