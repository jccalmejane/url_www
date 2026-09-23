import { NextResponse } from "next/server"
import { RESP_COOKIE } from "@/lib/responsable-auth"

export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(RESP_COOKIE, "", { path: "/", maxAge: 0 })
  return res
}
