import { NextResponse } from "next/server"
import { estAdmin } from "@/lib/admin-auth"
import {
  lireJson,
  ecrireJson,
  enregistrerFichierPublic,
  slugifier,
} from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import { libelleDepuisQuand, lireQuand } from "@/lib/peremption"
import type { UnionEvent } from "@/content/events"
import type { ActivityInfo } from "@/content/activities"

const FICHIER = "events.json"
const MAX_IMAGE = 8 * 1024 * 1024 // 8 Mo

export async function POST(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const form = await request.formData()
  const quand = String(form.get("quand") ?? "").trim()
  // Le libellé affiché est libre ; laissé vide, on le fabrique depuis la date.
  const date =
    String(form.get("date") ?? "").trim() ||
    (quand ? libelleDepuisQuand(quand) : "")
  const title = String(form.get("title") ?? "").trim()
  const desc = String(form.get("desc") ?? "").trim()
  const place = String(form.get("place") ?? "").trim()
  const activite = String(form.get("activite") ?? "").trim()
  const photo = form.get("photo")

  if (!title) {
    return NextResponse.json({ ok: false, erreur: "Le titre est obligatoire" }, { status: 400 })
  }
  // La vraie date est exigée : c'est elle qui permet de retirer l'actualité
  // toute seule une fois passée (§ 2.3). Sans elle, elle resterait à vie.
  if (!lireQuand(quand)) {
    return NextResponse.json(
      { ok: false, erreur: "La date de l'événement est obligatoire (jour, mois, année)" },
      { status: 400 }
    )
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
    quand,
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
