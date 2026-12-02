import type { Metadata } from "next"
import { exigerAdmin } from "@/lib/admin-auth"
import { lireJson } from "@/lib/content-store"
import { site } from "@/lib/site"
import type { Publication } from "@/content/publications"
import { modeleLettre } from "@/components/admin/newsletter/blocs"
import { EditeurPublication } from "./editeur-client"

export const metadata: Metadata = {
  title: "Composer une publication — Administration",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function AdminPublicationsPage({
  searchParams,
}: {
  // slug : modifier une publication ; copie : partir d'une publication
  // existante ; modele=lettre : partir du modèle de lettre d'information
  searchParams: Promise<{ slug?: string; copie?: string; modele?: string; nouveau?: string }>
}) {
  await exigerAdmin()
  const { slug, copie, modele, nouveau } = await searchParams
  const publications = await lireJson<Publication[]>("publications.json")
  const initiale = slug ? publications.find((p) => p.slug === slug) : undefined

  let depart: Partial<Publication> | undefined
  if (!initiale && copie) {
    const src = publications.find((p) => p.slug === copie)
    if (src) depart = { ...structuredClone(src), slug: "", titre: `${src.titre} (copie)`, publiee: false }
  } else if (!initiale && modele === "lettre") {
    depart = modeleLettre()
  }

  // Adresse publique du site : les liens et images de l'e-mail exporté
  // doivent pointer vers le site en ligne.
  const origine = (process.env.APP_URL || site.url).trim().replace(/\/+$/, "")

  return (
    <EditeurPublication
      // Nouvelle clé = éditeur réinitialisé quand on change de publication
      key={slug ?? (copie ? `copie-${copie}` : modele ? `modele-${modele}` : `vierge-${nouveau ?? ""}`)}
      publications={publications}
      initiale={initiale}
      depart={depart}
      origine={origine}
    />
  )
}
