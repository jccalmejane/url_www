// Retour de la connexion Microsoft : échange le code contre un jeton,
// identifie l'utilisateur via Microsoft Graph, vérifie qu'il a un compte
// (ou figure dans ADMIN_ALLOWED_EMAILS), puis ouvre la session.
import { NextRequest, NextResponse } from "next/server"
import {
  ANCIENS_COOKIES,
  SESSION_COOKIE,
  accueilDe,
  connexionMicrosoft,
  optionsCookie,
} from "@/lib/acces"

function versConnexion(appUrl: string, erreur: string) {
  const res = NextResponse.redirect(`${appUrl}/admin/connexion?erreur=${erreur}`)
  res.cookies.set("url_admin_oauth", "", { path: "/", maxAge: 0 })
  return res
}

export async function GET(request: NextRequest) {
  const appUrl = (process.env.APP_URL ?? "http://localhost:3010").trim().replace(/\/$/, "")
  const tenant = process.env.MS_TENANT_ID?.trim()
  const clientId = process.env.MS_CLIENT_ID?.trim()
  const clientSecret = process.env.MS_CLIENT_SECRET?.trim()
  if (!tenant || !clientId) return versConnexion(appUrl, "config")

  const code = request.nextUrl.searchParams.get("code")
  const state = request.nextUrl.searchParams.get("state")
  const cookieOauth = request.cookies.get("url_admin_oauth")?.value
  const [stateAttendu, verifier] = (cookieOauth ?? "").split(".")
  if (!code || !state || !verifier || state !== stateAttendu) {
    return versConnexion(appUrl, "etat")
  }

  // Échange du code contre un jeton d'accès
  const corps = new URLSearchParams({
    client_id: clientId,
    grant_type: "authorization_code",
    code,
    redirect_uri: `${appUrl}/api/admin/ms-callback`,
    code_verifier: verifier,
    ...(clientSecret ? { client_secret: clientSecret } : {}),
  })
  const jetonRes = await fetch(
    `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: corps,
    }
  )
  if (!jetonRes.ok) {
    console.error("ms-callback: échange de code refusé", await jetonRes.text())
    return versConnexion(appUrl, "jeton")
  }
  const jeton = await jetonRes.json()

  // Identité de l'utilisateur via Microsoft Graph
  const moiRes = await fetch("https://graph.microsoft.com/v1.0/me", {
    headers: { Authorization: `Bearer ${jeton.access_token}` },
  })
  if (!moiRes.ok) return versConnexion(appUrl, "profil")
  const moi = await moiRes.json()
  const email: string | undefined = moi.mail || moi.userPrincipalName

  const resultat = await connexionMicrosoft(email)
  if (!resultat) {
    console.warn("ms-callback: connexion refusée pour", email)
    return versConnexion(appUrl, "nonautorise")
  }

  const res = NextResponse.redirect(`${appUrl}${accueilDe(resultat.session)}`)
  res.cookies.set("url_admin_oauth", "", { path: "/", maxAge: 0 })
  res.cookies.set(SESSION_COOKIE, resultat.jeton, optionsCookie())
  for (const c of ANCIENS_COOKIES) res.cookies.set(c, "", { path: "/", maxAge: 0 })
  return res
}
