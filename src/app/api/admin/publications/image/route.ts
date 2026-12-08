// Téléversement d'une image depuis l'éditeur par blocs.
import { NextResponse } from "next/server"
import { autorise } from "@/lib/acces"
import { enregistrerFichierPublic, slugifier } from "@/lib/content-store"

const MAX_IMAGE = 8 * 1024 * 1024 // 8 Mo

export async function POST(request: Request) {
  // Les responsables d'activité composent leurs comptes rendus : ils doivent
  // pouvoir déposer les photos qui vont avec.
  if (!(await autorise("responsable"))) return NextResponse.json({ ok: false }, { status: 401 })
  const form = await request.formData()
  const photo = form.get("photo")
  if (!(photo instanceof File) || photo.size === 0) {
    return NextResponse.json({ ok: false, erreur: "Aucune image reçue" }, { status: 400 })
  }
  if (photo.size > MAX_IMAGE) {
    return NextResponse.json({ ok: false, erreur: "Image trop volumineuse (8 Mo max)" }, { status: 400 })
  }
  const ext = photo.name.toLowerCase().match(/\.(jpe?g|png|webp|gif)$/)?.[1]
  if (!ext) {
    return NextResponse.json(
      { ok: false, erreur: "Format accepté : jpg, png, webp, gif" },
      { status: 400 }
    )
  }
  const nom = `${Date.now()}-${slugifier(photo.name.replace(/\.[^.]+$/, "")).slice(0, 40) || "image"}.${ext}`
  await enregistrerFichierPublic(`media/publications/${nom}`, Buffer.from(await photo.arrayBuffer()))
  return NextResponse.json({ ok: true, url: `/media/publications/${nom}` })
}
