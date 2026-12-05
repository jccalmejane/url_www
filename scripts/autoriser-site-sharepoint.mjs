// Donne à l'application UnionRL-Events-API le droit d'ÉCRIRE dans le site
// SharePoint indiqué par SP_SITE — l'étape que `Sites.Selected` exige et
// qui ne peut pas se faire depuis le portail Azure.
//
//   node scripts/autoriser-site-sharepoint.mjs
//
// L'authentification se fait par code d'appareil : le script affiche un code,
// vous l'entrez dans votre navigateur avec votre compte administrateur. Le
// script ne voit jamais votre mot de passe.
//
// Le jeton obtenu est délégué : il n'excède jamais vos propres droits, et il
// n'est ni affiché ni conservé sur le disque.

import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"

// Application publique first-party « Microsoft Graph Command Line Tools »,
// présente dans tous les locataires : elle sert uniquement à porter votre
// authentification, aucune inscription supplémentaire n'est nécessaire.
const CLIENT_OUTIL = "14d82eec-204b-4c2f-b7e8-296a70dab67e"
const PORTEE = "https://graph.microsoft.com/Sites.FullControl.All offline_access"

const RACINE = process.cwd()
const vert = (t) => `\x1b[32m${t}\x1b[0m`
const rouge = (t) => `\x1b[31m${t}\x1b[0m`
const gras = (t) => `\x1b[1m${t}\x1b[0m`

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

function arreter(message, conseils = []) {
  console.log(`\n  ${rouge("ECHEC")} ${message}`)
  for (const c of conseils) console.log(`    • ${c}`)
  console.log("")
  process.exit(1)
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

await chargerEnv()

const tenant = process.env.MS_TENANT_ID?.trim()
const appId = process.env.MS_CLIENT_ID?.trim()
const site = process.env.SP_SITE?.trim()

if (!tenant || !appId) arreter("MS_TENANT_ID ou MS_CLIENT_ID absent de .env.local")
if (!site) {
  arreter("SP_SITE absent de .env.local", [
    'Ajoutez : SP_SITE=unionrl.sharepoint.com:/sites/backofficesiteUnion',
  ])
}

console.log(gras("\nAutorisation d'écriture de l'application sur le site SharePoint"))
console.log(`  site        : ${site}`)
console.log(`  application : ${appId}`)

// ─── 1. Demande d'un code d'appareil ────────────────────────────────────
const demande = await fetch(
  `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/devicecode`,
  {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_OUTIL, scope: PORTEE }),
  }
)
if (!demande.ok) {
  arreter(`demande de code refusée (HTTP ${demande.status})`, [
    (await demande.text()).slice(0, 300),
  ])
}
const appareil = await demande.json()

// Écrit le code dans un fichier à part, pour pouvoir vous le transmettre
// pendant que le script continue d'attendre.
await writeFile(
  path.join(RACINE, "scripts", "code-appareil.txt"),
  `${appareil.user_code}\n${appareil.verification_uri}\n`,
  "utf8"
)

console.log(`\n${gras("  ─── À FAIRE MAINTENANT ───")}`)
console.log(`\n  1. Ouvrez : ${gras(appareil.verification_uri)}`)
console.log(`  2. Entrez le code : ${gras(vert(appareil.user_code))}`)
console.log(`  3. Connectez-vous avec votre compte administrateur du locataire Union`)
console.log(`  4. Acceptez la demande d'autorisation\n`)
console.log(`  (le code expire dans ${Math.round(appareil.expires_in / 60)} minutes)`)
console.log(`\n  J'attends...`)

// ─── 2. Attente de votre authentification ───────────────────────────────
const limite = Date.now() + appareil.expires_in * 1000
let intervalle = (appareil.interval ?? 5) * 1000
let jeton = null

while (Date.now() < limite) {
  await pause(intervalle)
  const res = await fetch(
    `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        client_id: CLIENT_OUTIL,
        device_code: appareil.device_code,
      }),
    }
  )
  const data = await res.json()

  if (res.ok) {
    jeton = data.access_token
    break
  }
  if (data.error === "authorization_pending") continue
  if (data.error === "slow_down") {
    intervalle += 5000
    continue
  }
  if (data.error === "authorization_declined") arreter("vous avez refusé la demande")
  if (data.error === "expired_token") arreter("le code a expiré — relancez le script")
  arreter(`authentification refusée : ${data.error}`, [
    String(data.error_description ?? "").slice(0, 300),
  ])
}
if (!jeton) arreter("délai dépassé — relancez le script")

console.log(`  ${vert("OK")}   authentification réussie`)

const entetes = { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }

// ─── 3. Identifiant du site ─────────────────────────────────────────────
const cible = site.includes(":")
  ? `https://graph.microsoft.com/v1.0/sites/${site}`
  : `https://graph.microsoft.com/v1.0/sites/${site}`

const siteRes = await fetch(cible, { headers: entetes })
if (!siteRes.ok) {
  arreter(`site introuvable (HTTP ${siteRes.status})`, [
    "Vérifiez SP_SITE dans .env.local.",
    (await siteRes.text()).slice(0, 300),
  ])
}
const siteInfo = await siteRes.json()
console.log(`  ${vert("OK")}   site « ${siteInfo.displayName ?? siteInfo.name} » trouvé`)

// ─── 4. Y a-t-il déjà une autorisation pour cette application ? ─────────
const dejaRes = await fetch(
  `https://graph.microsoft.com/v1.0/sites/${siteInfo.id}/permissions`,
  { headers: entetes }
)
if (dejaRes.ok) {
  const deja = await dejaRes.json()
  const existante = (deja.value ?? []).find((p) =>
    (p.grantedToIdentities ?? p.grantedToIdentitiesV2 ?? []).some(
      (i) => i.application?.id === appId
    )
  )
  if (existante) {
    console.log(
      `  ${vert("OK")}   une autorisation existe déjà : ${(existante.roles ?? []).join(", ")}`
    )
    if ((existante.roles ?? []).includes("write")) {
      console.log(`\n${vert(gras("  Rien à faire : l'écriture est déjà autorisée."))}\n`)
      process.exit(0)
    }
    console.log("        (elle sera complétée par une autorisation d'écriture)")
  }
}

// ─── 5. Octroi de l'écriture ────────────────────────────────────────────
const octroi = await fetch(
  `https://graph.microsoft.com/v1.0/sites/${siteInfo.id}/permissions`,
  {
    method: "POST",
    headers: entetes,
    body: JSON.stringify({
      roles: ["write"],
      grantedToIdentities: [
        { application: { id: appId, displayName: "Site Union" } },
      ],
    }),
  }
)
if (!octroi.ok) {
  arreter(`octroi refusé (HTTP ${octroi.status})`, [
    "Votre compte doit être administrateur SharePoint ou global.",
    (await octroi.text()).slice(0, 400),
  ])
}
const resultat = await octroi.json()
console.log(`  ${vert("OK")}   écriture accordée (rôles : ${(resultat.roles ?? []).join(", ")})`)

console.log(`\n${vert(gras("  L'application peut désormais écrire dans ce site."))}`)
console.log(`  Vérifiez l'ensemble avec : node scripts/verifier-sharepoint.mjs\n`)
