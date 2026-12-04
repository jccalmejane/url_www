// Connexion par identifiant + mot de passe (identifiant vide = mot de passe
// commun de secours). Sert aussi d'ancienne adresse /api/responsable/login.
import { NextResponse } from "next/server"
import {
  ANCIENS_COOKIES,
  SESSION_COOKIE,
  accueilDe,
  connexionParMotDePasse,
  optionsCookie,
} from "@/lib/acces"

export async function POST(request: Request) {
  const { login, password } = await request.json().catch(() => ({}))
  const resultat =
    typeof password === "string" && password
      ? await connexionParMotDePasse(typeof login === "string" ? login : "", password)
      : null
  if (!resultat) {
    // Petit délai pour décourager les essais en rafale
    await new Promise((r) => setTimeout(r, 800))
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true, destination: accueilDe(resultat.session) })
  res.cookies.set(SESSION_COOKIE, resultat.jeton, optionsCookie())
  for (const c of ANCIENS_COOKIES) res.cookies.set(c, "", { path: "/", maxAge: 0 })
  return res
}
