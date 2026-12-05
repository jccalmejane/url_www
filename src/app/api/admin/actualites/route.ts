import { NextResponse } from "next/server"
import { estAdmin } from "@/lib/admin-auth"
import {
  lireJson,
  ecrireJson,
  enregistrerFichierPublic,
  slugifier,
} from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import type { UnionEvent } from "@/content/events"
import type { ActivityInfo } from "@/content/activities"

const FICHIER = "events.json"
const MAX_IMAGE = 8 * 1024 * 1024 // 8 Mo

export async function POST(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const form = await request.formData()
  const date = String(form.get("date") ?? "").trim()
  const title = String(form.get("title") ?? "").trim()
  const desc = String(form.get("desc") ?? "").trim()
  const place = String(form.get("place") ?? "").trim()
  const activite = String(form.get("activite") ?? "").trim()
  const photo = form.get("photo")

  if (!date || !title) {
    return NextResponse.json({ ok: false, erreur: "Date et titre obligatoires" }, { status: 400 })
  }
  if (activite) {
    const activites = await lireJson<ActivityInfo[]>("activities.json")
    if (!activites.some((a) => a.slug === activite)) {
      return NextResponse.json({ ok: false, erreur: "Activité associée inconnue" }, { status: 400 })
    }
  }

  let image: string | undefined
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_IMAGE) {
      return NextResponse.json({ ok: false, erreur: "Photo trop volumineuse (8 Mo max)" }, { status: 400 })
    }
    const ext = photo.name.toLowerCase().match(/\.(jpe?g|png|webp)$/)?.[1]
    if (!ext) {
      return NextResponse.json({ ok: false, erreur: "La photo doit être une image (jpg, png, webp)" }, { status: 400 })
    }
    const nom = `${Date.now()}-${slugifier(title) || "actualite"}.${ext}`
    await enregistrerFichierPublic(`media/actualites/${nom}`, Buffer.from(await photo.arrayBuffer()))
    image = `/media/actualites/${nom}`
  }

  const events = await lireJson<UnionEvent[]>(FICHIER)
  events.push({
    date,
    title,
    desc,
    place,
    ...(activite ? { activite } : {}),
    ...(image ? { image } : {}),
  })
  await ecrireJson(FICHIER, events)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const { index } = await request.json().catch(() => ({}))
  const events = await lireJson<UnionEvent[]>(FICHIER)
  if (typeof index !== "number" || index < 0 || index >= events.length) {
    return NextResponse.json({ ok: false, erreur: "Actualité introuvable" }, { status: 400 })
  }
  events.splice(index, 1)
  await ecrireJson(FICHIER, events)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}
