// Reproduit la lecture telle que l'application la fait (redirection suivie à
// la main) pour comprendre les coupures ECONNRESET : d'abord un fichier seul,
// puis trois en parallèle comme sur la page d'une activité.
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

const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")

async function lire(relatif) {
  const complet = racine ? `${racine}/${relatif}` : relatif
  const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/drives/${drive.id}/root:/${encode}:/content`,
    { headers: auth, redirect: "manual" }
  )
  if (res.status >= 300 && res.status < 400) {
    const adresse = res.headers.get("location")
    const dl = await fetch(adresse)
    const buf = Buffer.from(await dl.arrayBuffer())
    return `redirection suivie, ${buf.length} octets (HTTP ${dl.status})`
  }
  if (!res.ok) return `HTTP ${res.status}`
  const buf = Buffer.from(await res.arrayBuffer())
  return `direct, ${buf.length} octets`
}

const fichiers = [
  "data/content/activities.json",
  "data/content/events.json",
  "data/content/comptes-rendus.json",
]

console.log("\n— un par un —")
for (const f of fichiers) {
  try {
    console.log(`  ${f} : ${await lire(f)}`)
  } catch (e) {
    console.log(`  ${f} : ECHEC ${e.cause?.code ?? e.message}`)
  }
}

console.log("\n— les trois en parallèle —")
const resultats = await Promise.allSettled(fichiers.map(lire))
for (const [i, r] of resultats.entries()) {
  console.log(
    `  ${fichiers[i]} : ${
      r.status === "fulfilled"
        ? r.value
        : `ECHEC ${r.reason?.cause?.code ?? r.reason?.message}`
    }`
  )
}
console.log()
