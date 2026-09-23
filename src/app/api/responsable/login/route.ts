import { NextResponse } from "next/server"
import {
  RESP_COOKIE,
  creerJetonResponsable,
  verifierResponsable,
} from "@/lib/responsable-auth"

export async function POST(request: Request) {
  const { login, password } = await request.json().catch(() => ({}))
  if (typeof login !== "string" || typeof password !== "string") {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
  const slug = await verifierResponsable(login, password)
  if (!slug) {
    await new Promise((r) => setTimeout(r, 800)) // freine les essais en rafale
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(RESP_COOKIE, creerJetonResponsable(slug), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  })
  return res
}
