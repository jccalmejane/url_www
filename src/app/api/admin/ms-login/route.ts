// Départ de la connexion Microsoft (Entra ID) : redirige vers la page de
// connexion Microsoft de l'Union avec PKCE + state anti-CSRF.
import { createHash, randomBytes } from "node:crypto"
import { NextResponse } from "next/server"

export async function GET() {
  const tenant = process.env.MS_TENANT_ID?.trim()
  const clientId = process.env.MS_CLIENT_ID?.trim()
  // trim + retrait du / final : tolère les espaces glissés dans la config
  const appUrl = (process.env.APP_URL ?? "http://localhost:3010").trim().replace(/\/$/, "")
  if (!tenant || !clientId) {
    return NextResponse.json(
      { erreur: "Connexion Microsoft non configurée (MS_TENANT_ID / MS_CLIENT_ID)" },
      { status: 500 }
    )
  }

  const state = randomBytes(16).toString("hex")
  const verifier = randomBytes(32).toString("base64url")
  const challenge = createHash("sha256").update(verifier).digest("base64url")

  const autorise = new URL(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`)
  autorise.searchParams.set("client_id", clientId)
  autorise.searchParams.set("response_type", "code")
  autorise.searchParams.set("redirect_uri", `${appUrl}/api/admin/ms-callback`)
  autorise.searchParams.set("response_mode", "query")
  autorise.searchParams.set("scope", "openid profile email User.Read")
  autorise.searchParams.set("state", state)
  autorise.searchParams.set("code_challenge", challenge)
  autorise.searchParams.set("code_challenge_method", "S256")

  const res = NextResponse.redirect(autorise)
  res.cookies.set("url_admin_oauth", `${state}.${verifier}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600, // 10 minutes pour terminer la connexion
  })
  return res
}
