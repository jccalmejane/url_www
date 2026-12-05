import { NextResponse } from "next/server"
import { estAdmin, estSuperAdmin } from "@/lib/admin-auth"
import {
  lireJson,
  ecrireJson,
  enregistrerFichierPublic,
  slugifier,
} from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import type { ActivityInfo } from "@/content/activities"
import { CATEGORIES } from "@/content/site-data"

const FICHIER = "activities.json"
const MAX_IMAGE = 8 * 1024 * 1024 // 8 Mo

export async function POST(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const form = await request.formData()
  const name = String(form.get("name") ?? "").trim()
  const categorie = String(form.get("categorie") ?? "")
  const description = String(form.get("description") ?? "").trim()
  const whatsapp = String(form.get("whatsapp") ?? "").trim()
  const website = String(form.get("website") ?? "").trim()
  const photo = form.get("photo")

  if (!name || !description) {
    return NextResponse.json({ ok: false, erreur: "Nom et description obligatoires" }, { status: 400 })
  }
  if (!CATEGORIES.some((c) => c.name === categorie)) {
    return NextResponse.json({ ok: false, erreur: "Catégorie inconnue" }, { status: 400 })
  }
  for (const [champ, valeur] of [["whatsapp", whatsapp], ["website", website]] as const) {
    if (valeur && !/^https?:\/\//.test(valeur)) {
      return NextResponse.json(
        { ok: false, erreur: `Le lien ${champ} doit commencer par http(s)://` },
        { status: 400 }
      )
    }
  }

  const slug = slugifier(name)
  if (!slug) return NextResponse.json({ ok: false, erreur: "Nom invalide" }, { status: 400 })
  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  if (activites.some((a) => a.slug === slug)) {
    return NextResponse.json({ ok: false, erreur: `L'activité « ${name} » existe déjà` }, { status: 400 })
  }

  // Infos pratiques (toutes optionnelles)
  const practical: Record<string, string> = {}
  for (const champ of ["public", "animateur", "contact", "lieu", "cotisation", "horaires", "note"]) {
    const v = String(form.get(`practical_${champ}`) ?? "").trim()
    if (v) practical[champ] = v
  }

  const entree: ActivityInfo = {
    slug,
    name,
    categorie,
    description,
    ...(Object.keys(practical).length ? { practical } : {}),
    ...(whatsapp ? { whatsapp } : {}),
    ...(website ? { website } : {}),
    events: [],
    journal: [],
  }

  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_IMAGE) {
      return NextResponse.json({ ok: false, erreur: "Photo trop volumineuse (8 Mo max)" }, { status: 400 })
    }
    const ext = photo.name.toLowerCase().match(/\.(jpe?g|png|webp)$/)?.[1]
    if (!ext) {
      return NextResponse.json({ ok: false, erreur: "La photo doit être une image (jpg, png, webp)" }, { status: 400 })
    }
    await enregistrerFichierPublic(
      `media/activities/${slug}.${ext}`,
      Buffer.from(await photo.arrayBuffer())
    )
    entree.img = `/media/activities/${slug}.${ext}`
  }

  activites.push(entree)
  await ecrireJson(FICHIER, activites)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true, slug })
}

// Modification d'une activité existante (identifiée par son slug — l'adresse
// de sa page ne change pas, même si le nom est corrigé).
export async function PUT(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const form = await request.formData()
  const slug = String(form.get("slug") ?? "")
  const name = String(form.get("name") ?? "").trim()
  const categorie = String(form.get("categorie") ?? "")
  const description = String(form.get("description") ?? "").trim()
  const whatsapp = String(form.get("whatsapp") ?? "").trim()
  const website = String(form.get("website") ?? "").trim()
  const photo = form.get("photo")

  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  const activite = activites.find((a) => a.slug === slug)
  if (!activite) {
    return NextResponse.json({ ok: false, erreur: "Activité introuvable" }, { status: 400 })
  }
  if (!name || !description) {
    return NextResponse.json({ ok: false, erreur: "Nom et description obligatoires" }, { status: 400 })
  }
  if (!CATEGORIES.some((c) => c.name === categorie)) {
    return NextResponse.json({ ok: false, erreur: "Catégorie inconnue" }, { status: 400 })
  }
  for (const [champ, valeur] of [["whatsapp", whatsapp], ["website", website]] as const) {
    if (valeur && !/^https?:\/\//.test(valeur)) {
      return NextResponse.json(
        { ok: false, erreur: `Le lien ${champ} doit commencer par http(s)://` },
        { status: 400 }
      )
    }
  }

  activite.name = name
  activite.categorie = categorie
  activite.description = description
  if (whatsapp) activite.whatsapp = whatsapp
  else delete activite.whatsapp
  if (website) activite.website = website
  else delete activite.website

  // Infos pratiques : reconstruites depuis le formulaire (pré-rempli côté
  // client, donc vider un champ le supprime réellement)
  const practical: Record<string, string> = {}
  for (const champ of ["public", "animateur", "contact", "lieu", "cotisation", "horaires", "note"]) {
    const v = String(form.get(`practical_${champ}`) ?? "").trim()
    if (v) practical[champ] = v
  }
  if (Object.keys(practical).length) activite.practical = practical
  else delete activite.practical

  // Nouvelle photo : remplace l'ancienne ; sinon on garde l'existante
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_IMAGE) {
      return NextResponse.json({ ok: false, erreur: "Photo trop volumineuse (8 Mo max)" }, { status: 400 })
    }
    const ext = photo.name.toLowerCase().match(/\.(jpe?g|png|webp)$/)?.[1]
    if (!ext) {
      return NextResponse.json({ ok: false, erreur: "La photo doit être une image (jpg, png, webp)" }, { status: 400 })
    }
    await enregistrerFichierPublic(
      `media/activities/${slug}.${ext}`,
      Buffer.from(await photo.arrayBuffer())
    )
    // Suffixe anti-cache : le navigateur recharge la nouvelle image
    activite.img = `/media/activities/${slug}.${ext}?v=${Date.now()}`
  }

  await ecrireJson(FICHIER, activites)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}

// Suspendre ou réactiver une activité : { slug, suspendue: boolean }
export async function PATCH(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const { slug, suspendue } = await request.json().catch(() => ({}))
  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  const activite = activites.find((a) => a.slug === slug)
  if (!activite) {
    return NextResponse.json({ ok: false, erreur: "Activité introuvable" }, { status: 400 })
  }
  if (suspendue) activite.suspendue = true
  else delete activite.suspendue
  await ecrireJson(FICHIER, activites)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}

// Suppression : réservée aux super-administrateurs (les administrateurs de
// contenu peuvent suspendre une activité, pas la supprimer).
export async function DELETE(request: Request) {
  if (!(await estSuperAdmin())) {
    return NextResponse.json(
      { ok: false, erreur: "Seul un super-administrateur peut supprimer une activité" },
      { status: 403 }
    )
  }
  const { slug } = await request.json().catch(() => ({}))
  const activites = await lireJson<ActivityInfo[]>(FICHIER)
  const index = activites.findIndex((a) => a.slug === slug)
  if (index === -1) {
    return NextResponse.json({ ok: false, erreur: "Activité introuvable" }, { status: 400 })
  }
  // L'activité disparaît du site ; sa photo et son historique de lettres
  // restent sur le serveur par précaution.
  activites.splice(index, 1)
  await ecrireJson(FICHIER, activites)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}
