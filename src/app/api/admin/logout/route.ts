import { NextResponse } from "next/server"
import { ANCIENS_COOKIES, SESSION_COOKIE } from "@/lib/acces"

export async function POST() {
  const res = NextResponse.json({ ok: true })
  for (const c of [SESSION_COOKIE, ...ANCIENS_COOKIES]) {
    res.cookies.set(c, "", { path: "/", maxAge: 0 })
  }
  return res
}
