// Enregistrement des publications composées dans l'éditeur par blocs.
//
// Deux publics : les administrateurs de contenu, qui composent ce qu'ils
// veulent, et les responsables d'activité, qui composent les comptes rendus
// de LEURS activités — et rien d'autre. Le contrôle se fait ici, pas dans
// l'interface : c'est le serveur qui décide.
import { NextResponse } from "next/server"
import { aLeRole, autorise, peutGererActivite, type Session } from "@/lib/acces"
import { lireJson, ecrireJson, slugifier } from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import type { Bloc, Publication, Theme } from "@/content/publications"

const FICHIER = "publications.json"

const TYPES_SIMPLES = new Set([
  "titre",
  "texte",
  "image",
  "galerie",
  "bouton",
  "separateur",
  "espaceur",
  "agenda",
  "video",
  "reseaux",
  "qrcode",
])

function estObjet(x: unknown): x is Record<string, unknown> {
  return Boolean(x) && typeof x === "object" && !Array.isArray(x)
}

// Blocs de premier niveau : blocs simples ou sections en colonnes (qui ne
// contiennent elles-mêmes que des blocs simples).
function blocsValides(blocs: unknown): blocs is Bloc[] {
  return (
    Array.isArray(blocs) &&
    blocs.every((b) => {
      if (!estObjet(b)) return false
      if (b.type === "colonnes") {
        return (
          Array.isArray(b.colonnes) &&
          b.colonnes.every(
            (col) =>
              Array.isArray(col) &&
              col.every((x) => estObjet(x) && TYPES_SIMPLES.has(String(x.type)))
          )
        )
      }
      return TYPES_SIMPLES.has(String(b.type))
    })
  )
}

/** Une publication est la sienne si elle porte une de ses activités. */
function peutToucher(session: Session, p: Publication | undefined): boolean {
  if (aLeRole(session, "contenu")) return true
  return Boolean(p?.activite && peutGererActivite(session, p.activite))
}

export async function POST(request: Request) {
  const session = await autorise("responsable")
  if (!session) return NextResponse.json({ ok: false }, { status: 401 })
  const corps = await request.json().catch(() => null)
  const { slug, titre, date, publiee, blocs, theme, resume, activite } = corps ?? {}

  if (typeof titre !== "string" || !titre.trim()) {
    return NextResponse.json({ ok: false, erreur: "Le titre est obligatoire" }, { status: 400 })
  }
  if (!blocsValides(blocs)) {
    return NextResponse.json({ ok: false, erreur: "Contenu invalide" }, { status: 400 })
  }

  const rattachee = typeof activite === "string" && activite.trim() ? activite.trim() : undefined
  // Un responsable ne compose que pour ses activités : l'activité est alors
  // obligatoire, et doit être l'une des siennes.
  if (!aLeRole(session, "contenu") && !(rattachee && peutGererActivite(session, rattachee))) {
    return NextResponse.json(
      { ok: false, erreur: "Choisissez une de vos activités" },
      { status: 403 }
    )
  }

  const publications = await lireJson<Publication[]>(FICHIER)
  if (typeof slug === "string" && slug) {
    const existante = publications.find((p) => p.slug === slug)
    if (existante && !peutToucher(session, existante)) {
      return NextResponse.json({ ok: false }, { status: 403 })
    }
  }
  let cible = typeof slug === "string" && slug ? slug : slugifier(titre)
  if (!cible) {
    return NextResponse.json({ ok: false, erreur: "Titre invalide" }, { status: 400 })
  }
  // Nouvelle publication dont le titre existe déjà : on n'écrase pas
  // l'ancienne, on numérote l'adresse (ex. lettre-juin-2026-2).
  if (!slug) {
    const base = cible
    for (let n = 2; publications.some((p) => p.slug === cible); n++) cible = `${base}-${n}`
  }

  const entree: Publication = {
    slug: cible,
    titre: titre.trim(),
    date: String(date ?? "").trim(),
    publiee: Boolean(publiee),
    blocs: blocs as Bloc[],
    ...(estObjet(theme) ? { theme: theme as Theme } : {}),
    ...(typeof resume === "string" && resume.trim() ? { resume: resume.trim() } : {}),
    ...(rattachee ? { activite: rattachee } : {}),
  }

  const index = publications.findIndex((p) => p.slug === cible)
  if (index === -1) publications.unshift(entree)
  else publications[index] = entree

  await ecrireJson(FICHIER, publications)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true, slug: cible })
}

export async function DELETE(request: Request) {
  const session = await autorise("responsable")
  if (!session) return NextResponse.json({ ok: false }, { status: 401 })
  const { slug } = await request.json().catch(() => ({}))
  const publications = await lireJson<Publication[]>(FICHIER)
  const index = publications.findIndex((p) => p.slug === slug)
  if (index === -1) {
    return NextResponse.json({ ok: false, erreur: "Publication introuvable" }, { status: 400 })
  }
  if (!peutToucher(session, publications[index])) {
    return NextResponse.json({ ok: false }, { status: 403 })
  }
  publications.splice(index, 1)
  await ecrireJson(FICHIER, publications)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}
