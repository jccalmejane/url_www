// Enregistrement des publications composées dans l'éditeur par blocs.
import { NextResponse } from "next/server"
import { estAdmin } from "@/lib/admin-auth"
import { lireJson, ecrireJson, slugifier } from "@/lib/content-store"
import type { Bloc, Publication } from "@/content/publications"

const FICHIER = "publications.json"

const TYPES_BLOCS = new Set([
  "titre",
  "texte",
  "image",
  "galerie",
  "bouton",
  "separateur",
  "espaceur",
])

function blocsValides(blocs: unknown): blocs is Bloc[] {
  return (
    Array.isArray(blocs) &&
    blocs.every((b) => b && typeof b === "object" && TYPES_BLOCS.has((b as Bloc).type))
  )
}

export async function POST(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const corps = await request.json().catch(() => null)
  const { slug, titre, date, publiee, blocs } = corps ?? {}

  if (typeof titre !== "string" || !titre.trim()) {
    return NextResponse.json({ ok: false, erreur: "Le titre est obligatoire" }, { status: 400 })
  }
  if (!blocsValides(blocs)) {
    return NextResponse.json({ ok: false, erreur: "Contenu invalide" }, { status: 400 })
  }

  const publications = await lireJson<Publication[]>(FICHIER)
  const cible = typeof slug === "string" && slug ? slug : slugifier(titre)
  if (!cible) {
    return NextResponse.json({ ok: false, erreur: "Titre invalide" }, { status: 400 })
  }

  const entree: Publication = {
    slug: cible,
    titre: titre.trim(),
    date: String(date ?? "").trim(),
    publiee: Boolean(publiee),
    blocs: blocs as Bloc[],
  }

  const index = publications.findIndex((p) => p.slug === cible)
  if (index === -1) publications.unshift(entree)
  else publications[index] = entree

  await ecrireJson(FICHIER, publications)
  return NextResponse.json({ ok: true, slug: cible })
}

export async function DELETE(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const { slug } = await request.json().catch(() => ({}))
  const publications = await lireJson<Publication[]>(FICHIER)
  const index = publications.findIndex((p) => p.slug === slug)
  if (index === -1) {
    return NextResponse.json({ ok: false, erreur: "Publication introuvable" }, { status: 400 })
  }
  publications.splice(index, 1)
  await ecrireJson(FICHIER, publications)
  return NextResponse.json({ ok: true })
}
