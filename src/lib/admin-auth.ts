// Authentification de l'interface d'administration.
// Un mot de passe unique (ADMIN_PASSWORD dans .env.local) ouvre une session
// de 7 jours, matérialisée par un cookie signé HMAC (ADMIN_SESSION_SECRET).
import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export const ADMIN_COOKIE = "url_admin_session"
const SESSION_DUREE_MS = 7 * 24 * 60 * 60 * 1000 // 7 jours

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET
  if (!s) throw new Error("ADMIN_SESSION_SECRET manquant dans .env.local")
  return s
}

function signer(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex")
}

export function creerJetonSession(): string {
  const expiration = Date.now() + SESSION_DUREE_MS
  const payload = String(expiration)
  return `${payload}.${signer(payload)}`
}

export function verifierJeton(token: string | undefined): boolean {
  if (!token) return false
  const [payload, signature] = token.split(".")
  if (!payload || !signature) return false
  const attendu = signer(payload)
  const a = Buffer.from(signature)
  const b = Buffer.from(attendu)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false
  return Number(payload) > Date.now()
}

export function verifierMotDePasse(candidat: string): boolean {
  const reference = process.env.ADMIN_PASSWORD
  if (!reference) return false
  const a = Buffer.from(candidat)
  const b = Buffer.from(reference)
  // Comparaison à temps constant (longueurs égalisées via hachage)
  const ha = createHmac("sha256", secret()).update(a).digest()
  const hb = createHmac("sha256", secret()).update(b).digest()
  return timingSafeEqual(ha, hb)
}

// L'adresse e-mail figure-t-elle dans la liste des administrateurs
// (ADMIN_ALLOWED_EMAILS, séparées par des virgules) ?
export function emailAutorise(email: string | undefined): boolean {
  if (!email) return false
  const liste = (process.env.ADMIN_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return liste.includes(email.trim().toLowerCase())
}

export async function estAdmin(): Promise<boolean> {
  const jar = await cookies()
  return verifierJeton(jar.get(ADMIN_COOKIE)?.value)
}

// À appeler en tête de chaque page /admin : redirige vers la connexion.
export async function exigerAdmin(): Promise<void> {
  if (!(await estAdmin())) redirect("/admin/connexion")
}
