// Remplit le champ `quand` (la vraie date, "AAAA-MM-JJ") des actualités et des
// sorties d'activité qui n'en ont pas encore.
//
//   node scripts/dater-actualites.mjs            (simulation, n'écrit rien)
//   node scripts/dater-actualites.mjs --ecrire    (applique, disque + SharePoint)
//
// Pourquoi : jusqu'au 8 décembre 2026 la date était du texte libre sans année
// (« 21 NOV »). Le site devinait l'année, ce qui suffit pour trier mais pas
// pour décider qu'une actualité est périmée. Ce script est une reprise de
// l'existant, à passer une fois ; la saisie exige la vraie date depuis.
//
// Volontairement autonome (aucun import de l'application), sur le modèle de
// scripts/verifier-sharepoint.mjs. Aucun secret n'est affiché.

import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import dns from "node:dns"

// Sur ce poste, l'adresse IPv6 de Microsoft coupe la connexion.
dns.setDefaultResultOrder("ipv4first")

const RACINE = process.cwd()
const ECRIRE = process.argv.includes("--ecrire")
const FICHIERS = ["events.json", "activities.json"]

// ─── Lecture de la date depuis le libellé affiché ───────────────────────
const MOIS = {
  JANV: 0, JAN: 0, "FÉVR": 1, FEVR: 1, "FÉV": 1, FEV: 1, MARS: 2, AVR: 3,
  MAI: 4, JUIN: 5, JUIL: 6, "AOÛT": 7, AOUT: 7, SEPT: 8, OCT: 9, NOV: 10,
  "DÉC": 11, DEC: 11,
}

/**
 * « SAM 5 DÉC 2026 », « 26-27 SEPT », « 23 OU 29 AVR 2027 » → [an, mois, jour].
 * Pour une plage, le DERNIER jour : c'est à partir de là que l'événement est
 * passé. Sans année, l'occurrence la plus proche d'aujourd'hui — et non « la
 * prochaine à venir » comme le fait l'affichage, car ici une erreur d'un an
 * dans un sens fait disparaître un événement à venir.
 */
function deduire(libelle, aujourdhui = new Date()) {
  const brut = libelle.toUpperCase()
  const an = Number(brut.match(/(20\d\d)/)?.[1] ?? 0)
  const sansAn = brut.replace(/20\d\d/g, " ") // sinon « 2026 » donnerait le jour 26
  const jours = [...sansAn.matchAll(/(\d{1,2})(?!\d)/g)]
    .map((m) => Number(m[1]))
    .filter((j) => j >= 1 && j <= 31)
  if (!jours.length) return null
  const jour = Math.max(...jours)
  const mois = Object.keys(MOIS)
    .sort((a, b) => b.length - a.length) // « FÉVR » avant « FÉV »
    .find((m) => sansAn.includes(m))
  if (mois === undefined) return null
  if (an) return [an, MOIS[mois], jour]
  const annee = [-1, 0, 1]
    .map((d) => new Date(aujourdhui.getFullYear() + d, MOIS[mois], jour))
    .sort((a, b) => Math.abs(a - aujourdhui) - Math.abs(b - aujourdhui))[0]
  return [annee.getFullYear(), annee.getMonth(), annee.getDate()]
}

const iso = (t) =>
  t ? `${t[0]}-${String(t[1] + 1).padStart(2, "0")}-${String(t[2]).padStart(2, "0")}` : null

// ─── Microsoft Graph ────────────────────────────────────────────────────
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

async function connecter() {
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
  const jeton = (await res.json()).access_token

  const site = exiger("SP_SITE")
  const cible = site.includes(":")
    ? `https://graph.microsoft.com/v1.0/sites/${site}:/drive`
    : `https://graph.microsoft.com/v1.0/sites/${site}/drive`
  const rd = await appel(cible, { headers: { Authorization: `Bearer ${jeton}` } })
  if (!rd.ok) {
    console.error(`  ECHEC  bibliothèque introuvable (HTTP ${rd.status})`)
    process.exit(1)
  }
  const drive = (await rd.json()).id

  const adresse = (nom) => {
    const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
    const complet = racine ? `${racine}/data/content/${nom}` : `data/content/${nom}`
    const chemin = complet.split("/").filter(Boolean).map(encodeURIComponent).join("/")
    return `https://graph.microsoft.com/v1.0/drives/${drive}/root:/${chemin}`
  }

  return {
    async lire(nom) {
      const res = await appel(`${adresse(nom)}:/content`, {
        headers: { Authorization: `Bearer ${jeton}` },
      })
      if (!res.ok) {
        console.error(`  ECHEC  lecture de ${nom} (HTTP ${res.status})`)
        process.exit(1)
      }
      return JSON.parse(await res.text())
    },
    async ecrire(nom, data) {
      const res = await appel(`${adresse(nom)}:/content`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
        body: JSON.stringify(data, null, 2) + "\n",
      })
      if (!res.ok) {
        console.error(`  ECHEC  écriture de ${nom} (HTTP ${res.status}) ${await res.text()}`)
        process.exit(1)
      }
    },
  }
}

// ─── Traitement ─────────────────────────────────────────────────────────
/** Parcourt toutes les entrées datables d'un fichier de contenu. */
function entrees(nom, data) {
  if (nom === "events.json") return data
  return data.flatMap((a) =>
    (a.events ?? []).map((ev) => Object.assign(ev, { __ou: a.slug }))
  )
}

async function main() {
  await chargerEnv()
  const sp = await connecter()

  let total = 0
  let sansDate = 0
  const aEcrire = new Map()

  for (const nom of FICHIERS) {
    const data = await sp.lire(nom)
    const liste = entrees(nom, data)
    let touches = 0
    console.log(`\n  ${nom} — ${liste.length} entrée(s)`)
    for (const ev of liste) {
      total++
      if (ev.quand) continue
      const propose = iso(deduire(ev.date))
      if (!propose) {
        sansDate++
        console.log(`    ?? ${String(ev.date).padEnd(20)} ${ev.title} — date illisible, laissée telle quelle`)
        continue
      }
      console.log(
        `    → ${propose}  ${String(ev.date).padEnd(20)} ${ev.title}${ev.__ou ? ` (${ev.__ou})` : ""}`
      )
      ev.quand = propose
      touches++
    }
    for (const ev of liste) delete ev.__ou // marqueur de travail, jamais enregistré
    if (touches) aEcrire.set(nom, data)
    console.log(`    ${touches} date(s) ajoutée(s)`)
  }

  console.log(`\n  ${total} entrées examinées, ${sansDate} illisible(s).`)
  if (!aEcrire.size) {
    console.log("  Rien à écrire.")
    return
  }
  if (!ECRIRE) {
    console.log("\n  Simulation. Relancez avec --ecrire pour appliquer.")
    return
  }

  for (const [nom, data] of aEcrire) {
    const local = path.join(RACINE, "data", "content", nom)
    await writeFile(local, JSON.stringify(data, null, 2) + "\n", "utf8")
    await sp.ecrire(nom, data)
    // Relecture de contrôle : on ne se fie pas au code de retour seul.
    const relu = entrees(nom, await sp.lire(nom))
    const restants = relu.filter((e) => !e.quand).length
    console.log(`  OK     ${nom} écrit (disque + SharePoint) — ${restants} entrée(s) sans date`)
  }
}

await main()
