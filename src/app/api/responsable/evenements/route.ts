// Événements (sorties, agenda) de la page d'une activité, par son responsable
// ou un administrateur (droits vérifiés à chaque requête).
import { NextResponse } from "next/server"
import { peutGerer } from "@/lib/responsable-auth"
import { lireJson, ecrireJson } from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import type { ActivityInfo } from "@/content/activities"

const FICHIER = "activities.json"

export async function POST(request: Request) {
  const { activite: slug, date, title, desc, place } = await request.json().catch(() => ({}))
  if (!(await peutGerer(slug))) return NextResponse.json({ ok: false }, { status: 401 })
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
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  const { activite: slug, index } = await request.json().catch(() => ({}))
  if (!(await peutGerer(slug))) return NextResponse.json({ ok: false }, { status: 401 })
  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  const activite = activites.find((a) => a.slug === slug)
  if (!activite || typeof index !== "number" || index < 0 || index >= activite.events.length) {
    return NextResponse.json({ ok: false, erreur: "Événement introuvable" }, { status: 400 })
  }
  activite.events.splice(index, 1)
  await ecrireJson(FICHIER, activites)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}
