// Publications du responsable d'activité : section « Photos & actualités »
// des activités que la personne connectée peut gérer (vérifié à chaque requête).
import { NextResponse } from "next/server"
import { peutGerer } from "@/lib/responsable-auth"
import {
  lireJson,
  ecrireJson,
  enregistrerFichierPublic,
  slugifier,
} from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import type { ActivityInfo } from "@/content/activities"

const FICHIER = "activities.json"
const MAX_IMAGE = 8 * 1024 * 1024 // 8 Mo
const MAX_PHOTOS = 4

export async function POST(request: Request) {
  const form = await request.formData()
  const slug = String(form.get("activite") ?? "")
  if (!(await peutGerer(slug))) return NextResponse.json({ ok: false }, { status: 401 })
  const date = String(form.get("date") ?? "").trim()
  const title = String(form.get("title") ?? "").trim()
  const text = String(form.get("text") ?? "").trim()
  if (!date || !title) {
    return NextResponse.json({ ok: false, erreur: "Date et titre obligatoires" }, { status: 400 })
  }

  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  const activite = activites.find((a) => a.slug === slug)
  if (!activite) {
    return NextResponse.json({ ok: false, erreur: "Activité introuvable" }, { status: 400 })
  }

  const photos: string[] = []
  for (const p of form.getAll("photos")) {
    if (!(p instanceof File) || p.size === 0) continue
    if (photos.length >= MAX_PHOTOS) break
    if (p.size > MAX_IMAGE) {
      return NextResponse.json({ ok: false, erreur: "Photo trop volumineuse (8 Mo max)" }, { status: 400 })
    }
    const ext = p.name.toLowerCase().match(/\.(jpe?g|png|webp)$/)?.[1]
    if (!ext) {
      return NextResponse.json(
        { ok: false, erreur: "Les photos doivent être des images (jpg, png, webp)" },
        { status: 400 }
      )
    }
    const nom = `resp-${slug}-${Date.now()}-${photos.length + 1}-${slugifier(title).slice(0, 30) || "photo"}.${ext}`
    await enregistrerFichierPublic(`media/journal/${nom}`, Buffer.from(await p.arrayBuffer()))
    photos.push(`/media/journal/${nom}`)
  }

  activite.journal.unshift({
    date,
    title,
    ...(text ? { text } : {}),
    ...(photos.length ? { photos } : {}),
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
  if (!activite || typeof index !== "number" || index < 0 || index >= activite.journal.length) {
    return NextResponse.json({ ok: false, erreur: "Publication introuvable" }, { status: 400 })
  }
  // Les photos restent sur le serveur par précaution.
  activite.journal.splice(index, 1)
  await ecrireJson(FICHIER, activites)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}
