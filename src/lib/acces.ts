// Droits d'accès : 3 niveaux d'administrateurs.
//
//  - super       : tout, y compris la gestion des comptes et la suppression d'activités
//  - contenu     : lettres, actualités, fiches d'activités, espaces de toutes les activités
//  - responsable : uniquement l'espace de SES activités (journal photo, événements)
//
// Les comptes sont dans data/content/comptes.json. Une personne se connecte
// avec Microsoft (champ `email`) ou avec un identifiant + mot de passe
// (`login`, mot de passe haché scrypt + sel). Le rôle est relu à chaque
// requête : changer un rôle ou désactiver un compte prend effet aussitôt.
//
// Accès de secours (toujours super-administrateur, hors fichier) :
//  - les adresses de ADMIN_ALLOWED_EMAILS (connexion Microsoft) ;
//  - le mot de passe commun ADMIN_PASSWORD (identifiant laissé vide).
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ecrireJson, lireJson } from "./content-store"

import type { Role } from "./roles"
export { ROLES, type Role } from "./roles"

const RANG: Record<Role, number> = { responsable: 1, contenu: 2, super: 3 }

export type Compte = {
  id: string
  nom: string
  role: Role
  email?: string // connexion Microsoft
  login?: string // connexion par identifiant
  sel?: string
  hash?: string
  activites?: string[] // slugs gérés (responsable)
  desactive?: boolean
}

export type Session = {
  nom: string
  role: Role
  compteId?: string // absent pour les accès de secours
  secours?: "motdepasse" | "configuration"
  activites: string[] // ignoré au-delà du rôle responsable
}

export const SESSION_COOKIE = "url_session"
export const ANCIENS_COOKIES = ["url_admin_session", "url_resp_session"]
export const SESSION_DUREE_S = 7 * 24 * 60 * 60 // 7 jours
const FICHIER = "comptes.json"

// ---------- Comptes ----------

export async function lireComptes(): Promise<Compte[]> {
  return lireJson<Compte[]>(FICHIER).catch(() => [] as Compte[])
}

export async function ecrireComptes(comptes: Compte[]): Promise<void> {
  await ecrireJson(FICHIER, comptes)
}

export function hacherMotDePasse(motDePasse: string): { sel: string; hash: string } {
  const sel = randomBytes(16).toString("hex")
  const hash = scryptSync(motDePasse, sel, 64).toString("hex")
  return { sel, hash }
}

function memeMotDePasse(motDePasse: string, sel: string, hash: string): boolean {
  const attendu = Buffer.from(hash, "hex")
  const calcule = scryptSync(motDePasse, sel, attendu.length)
  return timingSafeEqual(calcule, attendu)
}

// ---------- Accès de secours ----------

function emailsConfiguration(): string[] {
  return (process.env.ADMIN_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function emailsSuperConfiguration(): string[] {
  return emailsConfiguration()
}

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET
  if (!s) throw new Error("ADMIN_SESSION_SECRET manquant dans .env.local")
  return s
}

function motDePasseCommunValide(candidat: string): boolean {
  const reference = process.env.ADMIN_PASSWORD
  if (!reference) return false
  // Comparaison à temps constant (longueurs égalisées via hachage)
  const ha = createHmac("sha256", secret()).update(candidat).digest()
  const hb = createHmac("sha256", secret()).update(reference).digest()
  return timingSafeEqual(ha, hb)
}

// ---------- Jeton de session ----------
// Le jeton désigne QUI est connecté (compte, e-mail Microsoft ou secours) ;
// le rôle n'y figure pas, il est relu dans comptes.json à chaque requête.

type Identite = { k: "c"; i: string } | { k: "m"; i: string } | { k: "s" }

function signer(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url")
}

export function creerJeton(identite: Identite): string {
  const payload = Buffer.from(
    JSON.stringify({ ...identite, e: Date.now() + SESSION_DUREE_S * 1000 })
  ).toString("base64url")
  return `${payload}.${signer(payload)}`
}

function lireJeton(token: string | undefined): Identite | null {
  if (!token) return null
  const [payload, signature] = token.split(".")
  if (!payload || !signature) return null
  const a = Buffer.from(signature)
  const b = Buffer.from(signer(payload))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const d = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    if (typeof d.e !== "number" || d.e < Date.now()) return null
    if (d.k === "s") return { k: "s" }
    if ((d.k === "c" || d.k === "m") && typeof d.i === "string") return { k: d.k, i: d.i }
  } catch {}
  return null
}

function sessionDuCompte(c: Compte): Session {
  return { nom: c.nom, role: c.role, compteId: c.id, activites: c.activites ?? [] }
}

async function resoudre(identite: Identite): Promise<Session | null> {
  if (identite.k === "s") {
    if (!process.env.ADMIN_PASSWORD) return null
    return { nom: "Accès de secours", role: "super", secours: "motdepasse", activites: [] }
  }
  const comptes = (await lireComptes()).filter((c) => !c.desactive)
  if (identite.k === "c") {
    const c = comptes.find((x) => x.id === identite.i)
    return c ? sessionDuCompte(c) : null
  }
  // Microsoft : la liste de configuration prime (toujours super-administrateur)
  const email = identite.i.toLowerCase()
  const c = comptes.find((x) => x.email?.toLowerCase() === email)
  if (emailsConfiguration().includes(email)) {
    return c
      ? { ...sessionDuCompte(c), role: "super" }
      : { nom: email, role: "super", secours: "configuration", activites: [] }
  }
  return c ? sessionDuCompte(c) : null
}

// ---------- Connexion ----------

// Identifiant + mot de passe ; identifiant vide = mot de passe commun de secours.
export async function connexionParMotDePasse(
  login: string,
  motDePasse: string
): Promise<{ jeton: string; session: Session } | null> {
  login = login.trim().toLowerCase()
  if (!login) {
    if (!motDePasseCommunValide(motDePasse)) return null
    const identite: Identite = { k: "s" }
    const session = await resoudre(identite)
    return session ? { jeton: creerJeton(identite), session } : null
  }
  const comptes = await lireComptes()
  const c = comptes.find((x) => x.login?.toLowerCase() === login && !x.desactive)
  // Calcul systématique pour un temps de réponse constant
  const ok = memeMotDePasse(motDePasse, c?.sel ?? "0000", c?.hash ?? "00".repeat(64))
  if (!c || !c.hash || !ok) return null
  return { jeton: creerJeton({ k: "c", i: c.id }), session: sessionDuCompte(c) }
}

export async function connexionMicrosoft(
  email: string | undefined
): Promise<{ jeton: string; session: Session } | null> {
  if (!email) return null
  const identite: Identite = { k: "m", i: email.trim().toLowerCase() }
  const session = await resoudre(identite)
  return session ? { jeton: creerJeton(identite), session } : null
}

export function optionsCookie() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DUREE_S,
  }
}

// Page d'arrivée après connexion, selon le rôle
export function accueilDe(session: Session): string {
  return RANG[session.role] >= RANG.contenu ? "/admin" : "/responsable"
}

// ---------- Contrôles ----------

export async function sessionCourante(): Promise<Session | null> {
  const jar = await cookies()
  const identite = lireJeton(jar.get(SESSION_COOKIE)?.value)
  return identite ? resoudre(identite) : null
}

export function aLeRole(session: Session | null, minimum: Role): boolean {
  return !!session && RANG[session.role] >= RANG[minimum]
}

// Pour les routes d'API : la session si le rôle suffit, sinon null.
export async function autorise(minimum: Role): Promise<Session | null> {
  const s = await sessionCourante()
  return s && aLeRole(s, minimum) ? s : null
}

// Pour les pages : redirige vers la connexion, ou vers l'accueil du rôle
// si la personne est connectée mais n'a pas les droits suffisants.
export async function exigerRole(minimum: Role): Promise<Session> {
  const s = await sessionCourante()
  if (!s) redirect("/admin/connexion")
  if (!aLeRole(s, minimum)) redirect(accueilDe(s))
  return s
}

export function peutGererActivite(session: Session, slug: string): boolean {
  return aLeRole(session, "contenu") || session.activites.includes(slug)
}
