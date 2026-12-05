// Reproduit hors de Next le téléchargement tel que src/lib/graph.ts le fait
// (node:https, agent: false, lectures sérialisées) pour savoir si les
// coupures ECONNRESET viennent de SharePoint ou de l'environnement Next.
import https from "node:https"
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

function telecharger(adresse, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(adresse, { agent: false, timeout: 30000, headers }, (res) => {
      const morceaux = []
      res.on("data", (m) => morceaux.push(m))
      res.on("end", () =>
        resolve({ status: res.statusCode, taille: Buffer.concat(morceaux).length })
      )
      res.on("error", reject)
    })
    req.on("timeout", () => req.destroy(new Error("délai dépassé")))
    req.on("error", reject)
  })
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) UnionRL-www/1.0 (+site de l'Union)"

void UA
void telecharger

const METHODES = {
  // Redirection suivie à la main, puis téléchargement par fetch.
  "redirection à la main": async (relatif) => {
    const adresse = await adresseDe(relatif)
    const r = await fetch(adresse, { cache: "no-store" })
    return `HTTP ${r.status}, ${(await r.arrayBuffer()).byteLength} o`
  },
  // Redirection laissée à fetch : l'en-tête Authorization doit être retiré
  // automatiquement puisque la redirection change d'origine.
  "redirection suivie par fetch": async (relatif) => {
    const complet = racine ? `${racine}/${relatif}` : relatif
    const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
    const r = await fetch(
      `https://graph.microsoft.com/v1.0/drives/${drive.id}/root:/${encode}:/content`,
      { headers: auth, cache: "no-store" }
    )
    return `HTTP ${r.status}, ${(await r.arrayBuffer()).byteLength} o`
  },
}

async function adresseDe(relatif) {
  const complet = racine ? `${racine}/${relatif}` : relatif
  const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/drives/${drive.id}/root:/${encode}:/content`,
    { headers: auth, redirect: "manual" }
  )
  if (res.status < 300 || res.status >= 400) {
    throw new Error(`pas de redirection (HTTP ${res.status})`)
  }
  return res.headers.get("location")
}

const fichiers = [
  "data/content/activities.json",
  "data/content/events.json",
  "data/content/newsletters.json",
  "data/content/comptes-rendus.json",
  "data/content/publications.json",
]

for (const [nom, methode] of Object.entries(METHODES)) {
  console.log(`\n— ${nom} —`)
  let echecs = 0
  const total = 2 * fichiers.length
  for (let tour = 1; tour <= 2; tour++) {
    for (const f of fichiers) {
      try {
        console.log(`  ${f.padEnd(34)} ${await methode(f)}`)
      } catch (e) {
        echecs++
        console.log(`  ${f.padEnd(34)} ECHEC ${e.cause?.code ?? e.code ?? e.message}`)
      }
    }
  }
  console.log(`  → ${echecs} échec(s) sur ${total}`)
}
console.log()
