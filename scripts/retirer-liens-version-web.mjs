// Retire le champ « url » (version web chez l'ancien prestataire d'emailing)
// de toutes les lettres d'information stockées dans SharePoint.
//
//   node scripts/retirer-liens-version-web.mjs            (simulation)
//   node scripts/retirer-liens-version-web.mjs --ecrire    (écrit vraiment)
//
// Ces liens contenaient, encodées en ASCII décimal dans l'adresse mais
// lisibles par n'importe qui, deux adresses de courriel personnelles. Le
// champ a été retiré du code ; ce script nettoie la donnée déjà en place.
//
// Volontairement autonome (aucun import de l'application), sur le modèle de
// scripts/verifier-sharepoint.mjs. Aucun secret n'est affiché.

import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import dns from "node:dns"

// Sur ce poste, l'adresse IPv6 de Microsoft coupe la connexion.
dns.setDefaultResultOrder("ipv4first")

const RACINE = process.cwd()
const FICHIER = "data/content/newsletters.json"
const ECRIRE = process.argv.includes("--ecrire")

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
      console.log(`  (configuration lue dans ${nom})`)
    } catch {
      /* fichier absent : on continue */
    }
  }
}

// Les appels à Microsoft se font souvent couper la connexion (ECONNRESET)
// depuis ce poste — la résolution IPv6 de Node y est pour beaucoup, d'où le
// `setDefaultResultOrder` ci-dessus. On réessaie généreusement.
async function appel(url, init, essais = 8) {
  for (let i = 1; ; i++) {
    try {
      return await fetch(url, init)
    } catch (e) {
      if (i >= essais) throw e
      console.log(`  (essai ${i} coupé : ${e.cause?.code ?? e.message} — on réessaie)`)
      await new Promise((r) => setTimeout(r, 1500 * i))
    }
  }
}

function exiger(nom) {
  const v = process.env[nom]?.trim()
  if (!v) {
    console.error(`  ECHEC  ${nom} n'est pas définie (voir .env.local)`)
    process.exit(1)
  }
  return v
}

async function obtenirJeton() {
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
    console.error(`  ECHEC  Microsoft a refusé le jeton (HTTP ${res.status})`)
    process.exit(1)
  }
  return (await res.json()).access_token
}

async function obtenirDrive(jeton) {
  // La forme « hote.sharepoint.com:/sites/Nom » exige un deux-points de
  // fermeture avant /drive ; un identifiant déjà résolu n'en veut pas.
  const site = exiger("SP_SITE")
  const cible = site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`
  const res = await appel(cible, { headers: { Authorization: `Bearer ${jeton}` } })
  if (!res.ok) {
    console.error(`  ECHEC  bibliothèque introuvable (HTTP ${res.status})`)
    process.exit(1)
  }
  return (await res.json()).id
}

function cheminDistant(relatif) {
  const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
  const complet = racine ? `${racine}/${relatif}` : relatif
  return complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
}

async function main() {
  await chargerEnv()
  const jeton = await obtenirJeton()
  const drive = await obtenirDrive(jeton)
  const base = `https://graph.microsoft.com/v1.0/drives/${drive}/root:/${cheminDistant(FICHIER)}`

  const lecture = await appel(`${base}:/content`, {
    headers: { Authorization: `Bearer ${jeton}` },
  })
  if (!lecture.ok) {
    console.error(`  ECHEC  lecture de ${FICHIER} (HTTP ${lecture.status})`)
    process.exit(1)
  }
  const lettres = JSON.parse(await lecture.text())
  console.log(`  OK     ${lettres.length} lettres lues dans SharePoint`)

  const avec = lettres.filter((l) => "url" in l)
  console.log(`  ${avec.length} lettres portent un lien « version web »`)
  for (const l of avec) {
    console.log(`    • ${l.slug} — PDF ${l.pdf ? "présent" : "ABSENT"}`)
  }
  const orphelines = avec.filter((l) => !l.pdf)
  if (orphelines.length) {
    console.error(
      `\n  ARRET  ${orphelines.length} lettre(s) n'auraient plus aucune archive ` +
        `lisible : ${orphelines.map((l) => l.slug).join(", ")}. Déposez leur PDF d'abord.`
    )
    process.exit(1)
  }
  if (!avec.length) {
    console.log("\n  Rien à faire : aucun lien à retirer.")
    return
  }

  const sauvegarde = path.join(RACINE, "newsletters-sharepoint-avant-retrait.json")
  await writeFile(sauvegarde, JSON.stringify(lettres, null, 2) + "\n", "utf8")
  console.log(`\n  Sauvegarde de la version SharePoint : ${sauvegarde}`)

  if (!ECRIRE) {
    console.log("\n  Simulation. Relancez avec --ecrire pour appliquer.")
    return
  }

  for (const l of lettres) delete l.url
  const ecriture = await appel(`${base}:/content`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
    body: JSON.stringify(lettres, null, 2) + "\n",
  })
  if (!ecriture.ok) {
    console.error(`  ECHEC  écriture (HTTP ${ecriture.status}) ${await ecriture.text()}`)
    process.exit(1)
  }

  const relecture = await appel(`${base}:/content`, {
    headers: { Authorization: `Bearer ${jeton}` },
  })
  const apres = JSON.parse(await relecture.text())
  const reste = apres.filter((l) => "url" in l).length
  console.log(
    reste === 0
      ? `  OK     ${avec.length} liens retirés, relecture confirmée (${apres.length} lettres)`
      : `  ECHEC  il reste ${reste} liens après écriture`
  )
  if (reste !== 0) process.exit(1)
}

await main()
