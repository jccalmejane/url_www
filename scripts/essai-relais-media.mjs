// Vérifie la route-relais des médias dans le cas qui compte en production :
// un fichier présent dans SharePoint mais ABSENT de public/.
//
// Dépose un témoin dans la bibliothèque, demande l'adresse publique
// correspondante au serveur local, puis retire le témoin.
//
//   node scripts/essai-relais-media.mjs [adresse-du-site]
import { readFile } from "node:fs/promises"
import path from "node:path"

const RACINE = process.cwd()
const SITE = process.argv[2] ?? "http://localhost:3010"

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

const sp = process.env.SP_SITE.trim()
const drive = await fetch(
  sp.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${sp}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${sp}/drive`,
  { headers: auth }
).then((r) => r.json())

const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
const nomTemoin = `essai-relais-${Date.now()}.txt`
const relatif = `public/media/${nomTemoin}`
const complet = racine ? `${racine}/${relatif}` : relatif
const encode = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
const item = `https://graph.microsoft.com/v1.0/drives/${drive.id}/root:/${encode}`

const contenu = `Témoin de la route-relais — ${new Date().toISOString()}\n`

console.log(`\nDépôt du témoin dans SharePoint : ${relatif}`)
const ecriture = await fetch(`${item}:/content`, {
  method: "PUT",
  headers: { ...auth, "Content-Type": "text/plain" },
  body: contenu,
})
console.log(`  HTTP ${ecriture.status}`)
if (!ecriture.ok) process.exit(1)

const adresse = `${SITE}/media/${nomTemoin}`
console.log(`\nDemande au site : ${adresse}`)
let verdict = 1
try {
  const res = await fetch(adresse, { cache: "no-store" })
  const texte = await res.text()
  console.log(`  HTTP ${res.status} ${res.headers.get("content-type")}`)
  console.log(`  corps : ${JSON.stringify(texte.slice(0, 80))}`)
  if (res.ok && texte === contenu) {
    console.log(`\n  SUCCES : le relais sert un fichier qui n'existe que dans SharePoint.`)
    verdict = 0
  } else {
    console.log(`\n  ECHEC : contenu inattendu.`)
  }
} catch (e) {
  console.log(`  ECHEC ${e.cause?.code ?? e.message}`)
}

console.log(`\nRetrait du témoin`)
const suppression = await fetch(item, { method: "DELETE", headers: auth })
console.log(`  HTTP ${suppression.status}\n`)

process.exit(verdict)
