// Comptes et droits d'accès — réservé aux super-administrateurs.
// Les mots de passe ne sont jamais renvoyés (seulement « défini / non défini »).
import { randomBytes } from "node:crypto"
import { NextResponse } from "next/server"
import {
  ROLES,
  autorise,
  ecrireComptes,
  hacherMotDePasse,
  lireComptes,
  type Compte,
  type Role,
} from "@/lib/acces"
import { lireJson, slugifier } from "@/lib/content-store"
import type { ActivityInfo } from "@/content/activities"

const MIN_MDP = 10

function erreur(message: string, status = 400) {
  return NextResponse.json({ ok: false, erreur: message }, { status })
}

// L'écriture passe par SharePoint. Si elle échoue, il faut le dire sans
// ambiguïté et SURTOUT ne pas suggérer de modifier le fichier du dépôt.
//
// Ce message disait auparavant « Faites la modification sur la version
// locale ». C'est précisément ce qui s'est produit le 8 décembre 2026 : neuf
// comptes d'administrateurs écrits à la main dans data/content/comptes.json,
// jamais arrivés dans SharePoint, et plus personne capable de se connecter au
// site en ligne pendant trois jours (§ 13 du journal des décisions). Le dépôt
// n'est qu'un repli : le modifier ne change rien pour les visiteurs.
async function sauver(comptes: Compte[]): Promise<NextResponse | null> {
  try {
    await ecrireComptes(comptes)
    return null
  } catch (e) {
    console.error("comptes: écriture impossible", e)
    return erreur(
      "Enregistrement impossible : le site n'a pas pu écrire dans SharePoint. " +
        "Rien n'a été modifié — réessayez dans un instant. Si cela persiste, " +
        "prévenez l'administrateur du site. Ne modifiez pas les fichiers du " +
        "dépôt : le site en ligne ne les lit pas.",
      503
    )
  }
}

type Saisie = {
  id?: string
  nom?: string
  role?: string
  email?: string
  login?: string
  motDePasse?: string
  activites?: unknown
  desactive?: boolean
}

// Valide la saisie et l'applique au compte (nouveau ou existant).
async function appliquer(
  compte: Compte,
  d: Saisie,
  autres: Compte[]
): Promise<string | null> {
  const nom = String(d.nom ?? "").trim()
  if (!nom) return "Le nom est obligatoire"
  if (!Object.hasOwn(ROLES, String(d.role))) return "Niveau d'accès inconnu"
  const role = d.role as Role

  const email = String(d.email ?? "").trim().toLowerCase()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Adresse e-mail invalide"
  if (email && autres.some((c) => c.email?.toLowerCase() === email)) {
    return "Cette adresse e-mail est déjà utilisée par un autre compte"
  }

  const login = String(d.login ?? "").trim().toLowerCase()
  if (login && !/^[a-z0-9._-]{3,40}$/.test(login)) {
    return "Identifiant : 3 à 40 caractères parmi lettres minuscules, chiffres, point, tiret"
  }
  if (login && autres.some((c) => c.login?.toLowerCase() === login)) {
    return "Cet identifiant est déjà utilisé"
  }

  const mdp = typeof d.motDePasse === "string" ? d.motDePasse : ""
  if (mdp && mdp.length < MIN_MDP) return `Mot de passe : ${MIN_MDP} caractères minimum`
  if (mdp && !login) return "Un mot de passe nécessite un identifiant"
  const garderMdp = login && !mdp && compte.hash && compte.login === login
  if (login && !mdp && !garderMdp) return "Choisissez un mot de passe pour cet identifiant"
  if (!email && !login) return "Indiquez une adresse Microsoft ou un identifiant (ou les deux)"

  let activites: string[] = []
  if (role === "responsable") {
    const connues = new Set(
      (await lireJson<ActivityInfo[]>("activities.json")).map((a) => a.slug)
    )
    activites = Array.isArray(d.activites)
      ? [...new Set(d.activites.filter((s): s is string => typeof s === "string" && connues.has(s)))]
      : []
    if (activites.length === 0) return "Choisissez au moins une activité pour un responsable"
  }

  compte.nom = nom
  compte.role = role
  if (email) compte.email = email
  else delete compte.email
  if (login) {
    compte.login = login
    if (mdp) Object.assign(compte, hacherMotDePasse(mdp))
  } else {
    delete compte.login
    delete compte.sel
    delete compte.hash
  }
  if (activites.length) compte.activites = activites
  else delete compte.activites
  if (d.desactive) compte.desactive = true
  else delete compte.desactive
  return null
}

export async function POST(request: Request) {
  if (!(await autorise("super"))) return erreur("Réservé aux super-administrateurs", 403)
  const d: Saisie = await request.json().catch(() => ({}))
  const comptes = await lireComptes()
  const base = slugifier(String(d.nom ?? "")) || "compte"
  const id = comptes.some((c) => c.id === base) ? `${base}-${randomBytes(3).toString("hex")}` : base
  const compte = { id } as Compte
  const probleme = await appliquer(compte, d, comptes)
  if (probleme) return erreur(probleme)
  comptes.push(compte)
  const echec = await sauver(comptes)
  if (echec) return echec
  return NextResponse.json({ ok: true, id })
}

export async function PUT(request: Request) {
  const session = await autorise("super")
  if (!session) return erreur("Réservé aux super-administrateurs", 403)
  const d: Saisie = await request.json().catch(() => ({}))
  const comptes = await lireComptes()
  const compte = comptes.find((c) => c.id === d.id)
  if (!compte) return erreur("Compte introuvable")
  if (compte.id === session.compteId && (d.role !== "super" || d.desactive)) {
    return erreur("Vous ne pouvez pas retirer vos propres droits de super-administrateur")
  }
  const copie = structuredClone(compte)
  const probleme = await appliquer(
    copie,
    d,
    comptes.filter((c) => c.id !== compte.id)
  )
  if (probleme) return erreur(probleme)
  comptes[comptes.indexOf(compte)] = copie
  const echec = await sauver(comptes)
  if (echec) return echec
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  const session = await autorise("super")
  if (!session) return erreur("Réservé aux super-administrateurs", 403)
  const { id } = await request.json().catch(() => ({}))
  const comptes = await lireComptes()
  const index = comptes.findIndex((c) => c.id === id)
  if (index === -1) return erreur("Compte introuvable")
  if (comptes[index].id === session.compteId) {
    return erreur("Vous ne pouvez pas supprimer votre propre compte")
  }
  comptes.splice(index, 1)
  const echec = await sauver(comptes)
  if (echec) return echec
  return NextResponse.json({ ok: true })
}
