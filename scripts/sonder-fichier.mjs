// Sonde un fichier précis de la bibliothèque SharePoint : présence, taille,
// et essai de création d'une session de téléversement sous un nom temporaire.
//
//   node scripts/sonder-fichier.mjs public/documents/lettres/lettre-2024-02.pdf
import { readFile } from "node:fs/promises"
import path from "node:path"

const RACINE = process.cwd()
const cible = process.argv[2]
if (!cible) {
  console.log("Usage : node scripts/sonder-fichier.mjs <chemin/relatif>")
  process.exit(1)
}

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

const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
const complet = racine ? `${racine}/${cible}` : cible
const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
const base = `https://graph.microsoft.com/v1.0/drives/${drive.id}/root:/${encode}`

// 1. L'élément existe-t-il ?
const meta = await fetch(`${base}`, { headers: auth })
console.log(`\nGET item : HTTP ${meta.status}`)
if (meta.ok) {
  const item = await meta.json()
  console.log(`  nom     : ${item.name}`)
  console.log(`  taille  : ${item.size} octets`)
  console.log(`  modifié : ${item.lastModifiedDateTime}`)
} else {
  console.log(`  ${(await meta.text()).slice(0, 300)}`)
}

// 2. Taille locale, pour comparaison
try {
  const local = await readFile(path.join(RACINE, cible))
  console.log(`  local   : ${local.length} octets`)
} catch {
  console.log(`  local   : illisible`)
}

// 3. Une session sous un nom temporaire passe-t-elle ?
const temporaire = `${base}.part-essai`
const essai = await fetch(`${temporaire}:/createUploadSession`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace" } }),
})
console.log(`\nsession sous nom temporaire : HTTP ${essai.status}`)
if (essai.ok) {
  const { uploadUrl } = await essai.json()
  const annule = await fetch(uploadUrl, { method: "DELETE" })
  console.log(`  annulation de l'essai : HTTP ${annule.status}`)
} else {
  console.log(`  ${(await essai.text()).slice(0, 300)}`)
}

// 4. Et sous le nom final ?
const direct = await fetch(`${base}:/createUploadSession`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace" } }),
})
console.log(`\nsession sous le nom final : HTTP ${direct.status}`)
if (direct.ok) {
  const { uploadUrl } = await direct.json()
  const annule = await fetch(uploadUrl, { method: "DELETE" })
  console.log(`  annulation de l'essai : HTTP ${annule.status}`)
} else {
  console.log(`  ${(await direct.text()).slice(0, 300)}`)
}
console.log()
