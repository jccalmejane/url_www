// Authentification des responsables d'activité : comptes dans
// data/content/responsables.json (login, activité, mot de passe haché
// scrypt + sel), session dédiée séparée de l'administration générale.
import { scryptSync, timingSafeEqual, createHmac } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { lireJson } from "./content-store"

export const RESP_COOKIE = "url_resp_session"
const SESSION_DUREE_MS = 7 * 24 * 60 * 60 * 1000 // 7 jours

export type CompteResponsable = {
  login: string
  activite: string // slug de l'activité gérée
  sel: string
  hash: string
}

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET
  if (!s) throw new Error("ADMIN_SESSION_SECRET manquant dans .env.local")
  return s
}

function signer(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex")
}

// Vérifie login + mot de passe ; renvoie le slug de l'activité gérée, ou null.
export async function verifierResponsable(
  login: string,
  motDePasse: string
): Promise<string | null> {
  const comptes = await lireJson<CompteResponsable[]>("responsables.json").catch(
    () => [] as CompteResponsable[]
  )
  const compte = comptes.find((c) => c.login.toLowerCase() === login.trim().toLowerCase())
  // Calcul systématique pour un temps de réponse constant
  const sel = compte?.sel ?? "0000"
  const attendu = Buffer.from(compte?.hash ?? "00", "hex")
  const calcule = scryptSync(motDePasse, sel, attendu.length)
  if (!compte || !timingSafeEqual(calcule, attendu)) return null
  return compte.activite
}

export function creerJetonResponsable(slugActivite: string): string {
  const payload = `${Date.now() + SESSION_DUREE_MS}:${slugActivite}`
  return `${payload}.${signer(payload)}`
}

// Renvoie le slug de l'activité de la session, ou null si non connecté.
export async function activiteDeSession(): Promise<string | null> {
  const jar = await cookies()
  const token = jar.get(RESP_COOKIE)?.value
  if (!token) return null
  const point = token.lastIndexOf(".")
  if (point === -1) return null
  const payload = token.slice(0, point)
  const signature = token.slice(point + 1)
  const a = Buffer.from(signature)
  const b = Buffer.from(signer(payload))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  const [exp, slug] = payload.split(":")
  if (Number(exp) < Date.now() || !slug) return null
  return slug
}

// À appeler en tête de la page responsable : redirige vers la connexion.
export async function exigerResponsable(): Promise<string> {
  const slug = await activiteDeSession()
  if (!slug) redirect("/responsable/connexion")
  return slug
}
