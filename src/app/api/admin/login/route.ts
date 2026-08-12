import { NextResponse } from "next/server"
import { ADMIN_COOKIE, creerJetonSession, verifierMotDePasse } from "@/lib/admin-auth"

export async function POST(request: Request) {
  const { password } = await request.json().catch(() => ({ password: "" }))
  if (typeof password !== "string" || !verifierMotDePasse(password)) {
    // Petit délai pour décourager les essais en rafale
    await new Promise((r) => setTimeout(r, 800))
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, creerJetonSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  })
  return res
}
