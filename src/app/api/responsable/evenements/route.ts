// Événements (sorties, agenda) de la page de l'activité du responsable.
import { NextResponse } from "next/server"
import { activiteDeSession } from "@/lib/responsable-auth"
import { lireJson, ecrireJson } from "@/lib/content-store"
import type { ActivityInfo } from "@/content/activities"

const FICHIER = "activities.json"

export async function POST(request: Request) {
  const slug = await activiteDeSession()
  if (!slug) return NextResponse.json({ ok: false }, { status: 401 })
  const { date, title, desc, place } = await request.json().catch(() => ({}))
  if (!date || !title) {
    return NextResponse.json({ ok: false, erreur: "Date et titre obligatoires" }, { status: 400 })
  }
  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  const activite = activites.find((a) => a.slug === slug)
  if (!activite) {
    return NextResponse.json({ ok: false, erreur: "Activité introuvable" }, { status: 400 })
  }
  activite.events.push({
    date: String(date).trim(),
    title: String(title).trim(),
    ...(String(desc ?? "").trim() ? { desc: String(desc).trim() } : {}),
    ...(String(place ?? "").trim() ? { place: String(place).trim() } : {}),
  })
  await ecrireJson(FICHIER, activites)
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  const slug = await activiteDeSession()
  if (!slug) return NextResponse.json({ ok: false }, { status: 401 })
  const { index } = await request.json().catch(() => ({}))
  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  const activite = activites.find((a) => a.slug === slug)
  if (!activite || typeof index !== "number" || index < 0 || index >= activite.events.length) {
    return NextResponse.json({ ok: false, erreur: "Événement introuvable" }, { status: 400 })
  }
  activite.events.splice(index, 1)
  await ecrireJson(FICHIER, activites)
  return NextResponse.json({ ok: true })
}
