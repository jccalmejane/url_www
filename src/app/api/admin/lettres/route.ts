import { NextResponse } from "next/server"
import { estAdmin } from "@/lib/admin-auth"
import { lireJson, ecrireJson, enregistrerFichierPublic } from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import type { Newsletter } from "@/content/newsletters"

const FICHIER = "newsletters.json"
const MOIS: Record<string, string> = {
  Janvier: "01", Février: "02", Mars: "03", Avril: "04", Mai: "05", Juin: "06",
  Juillet: "07", Août: "08", Septembre: "09", Octobre: "10", Novembre: "11", Décembre: "12",
}
const MAX_PDF = 25 * 1024 * 1024 // 25 Mo
const MAX_IMAGE = 8 * 1024 * 1024 // 8 Mo

export async function POST(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const form = await request.formData()
  const mois = String(form.get("mois") ?? "")
  const annee = Number(form.get("annee") ?? 0)
  const url = String(form.get("url") ?? "").trim()
  const pdf = form.get("pdf")
  const vignette = form.get("vignette")

  if (!MOIS[mois] || annee < 2000 || annee > 2100) {
    return NextResponse.json({ ok: false, erreur: "Mois ou année invalide" }, { status: 400 })
  }
  if (url && !/^https?:\/\//.test(url)) {
    return NextResponse.json({ ok: false, erreur: "Le lien web doit commencer par http(s)://" }, { status: 400 })
  }
  const slug = `${annee}-${MOIS[mois]}`
  const lettres = await lireJson<Newsletter[]>(FICHIER)
  if (lettres.some((l) => l.slug === slug)) {
    return NextResponse.json({ ok: false, erreur: `La lettre ${mois} ${annee} existe déjà` }, { status: 400 })
  }

  const entree: Newsletter = {
    slug,
    titre: "Lettre d’information",
    date: `${mois} ${annee}`,
    annee,
    ...(url ? { url } : {}),
  }

  if (pdf instanceof File && pdf.size > 0) {
    if (pdf.size > MAX_PDF) {
      return NextResponse.json({ ok: false, erreur: "PDF trop volumineux (25 Mo max)" }, { status: 400 })
    }
    if (!pdf.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ ok: false, erreur: "Le fichier lettre doit être un PDF" }, { status: 400 })
    }
    const contenuPdf = Buffer.from(await pdf.arrayBuffer())
    await enregistrerFichierPublic(`documents/lettres/lettre-${slug}.pdf`, contenuPdf)
    entree.pdf = `/documents/lettres/lettre-${slug}.pdf`

    // Indexe le texte de la lettre pour l'assistant de recherche
    // (non bloquant : une erreur d'extraction n'empêche pas la publication).
    try {
      const { PDFParse } = await import("pdf-parse")
      const parser = new PDFParse({ data: contenuPdf })
      const texte = (await parser.getText()).text.replace(/\s+/g, " ").trim().slice(0, 1600)
      if (texte.length > 100) {
        type LettreTexte = { slug: string; date: string; texte: string }
        const index = await lireJson<LettreTexte[]>("lettres-texte.json").catch(
          () => [] as LettreTexte[]
        )
        const sansDoublon = index.filter((l) => l.slug !== slug)
        sansDoublon.unshift({ slug, date: entree.date, texte })
        await ecrireJson("lettres-texte.json", sansDoublon)
      }
    } catch (e) {
      console.warn("lettres: indexation du PDF impossible", e)
    }
  }

  if (vignette instanceof File && vignette.size > 0) {
    if (vignette.size > MAX_IMAGE) {
      return NextResponse.json({ ok: false, erreur: "Vignette trop volumineuse (8 Mo max)" }, { status: 400 })
    }
    if (!/\.(jpe?g|png|webp)$/i.test(vignette.name)) {
      return NextResponse.json({ ok: false, erreur: "La vignette doit être une image (jpg, png, webp)" }, { status: 400 })
    }
    await enregistrerFichierPublic(
      `media/newsletters/${slug}.jpg`,
      Buffer.from(await vignette.arrayBuffer())
    )
    entree.image = `/media/newsletters/${slug}.jpg`
  }

  if (!entree.pdf && !entree.url) {
    return NextResponse.json(
      { ok: false, erreur: "Fournissez au moins le PDF de la lettre ou son lien web" },
      { status: 400 }
    )
  }

  // En tête de liste : la lettre la plus récente est affichée in extenso
  lettres.unshift(entree)
  await ecrireJson(FICHIER, lettres)
  rafraichir(FICHIER)
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  if (!(await estAdmin())) return NextResponse.json({ ok: false }, { status: 401 })
  const { slug } = await request.json().catch(() => ({}))
  const lettres = await lireJson<Newsletter[]>(FICHIER)
  const index = lettres.findIndex((l) => l.slug === slug)
  if (index === -1) {
    return NextResponse.json({ ok: false, erreur: "Lettre introuvable" }, { status: 400 })
  }
  // L'entrée disparaît de la liste ; les fichiers (PDF, vignette) restent
  // sur le serveur par précaution.
  lettres.splice(index, 1)
  await ecrireJson(FICHIER, lettres)
  rafraichir(FICHIER)

  // Retire aussi la lettre de l'index de l'assistant de recherche
  try {
    type LettreTexte = { slug: string; date: string; texte: string }
    const idx = await lireJson<LettreTexte[]>("lettres-texte.json").catch(
      () => [] as LettreTexte[]
    )
    await ecrireJson(
      "lettres-texte.json",
      idx.filter((l) => l.slug !== slug)
    )
  } catch {}

  return NextResponse.json({ ok: true })
}
