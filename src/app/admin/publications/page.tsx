import type { Metadata } from "next"
import { aLeRole, exigerRole } from "@/lib/acces"
import { lireJson } from "@/lib/content-store"
import { site } from "@/lib/site"
import type { ActivityInfo } from "@/content/activities"
import type { Publication } from "@/content/publications"
import { modeleCompteRendu, modeleLettre } from "@/components/admin/newsletter/blocs"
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
  // existante ; modele=lettre ou compte-rendu : partir d'un modèle ;
  // activite : rattacher d'emblée la publication à une activité
  searchParams: Promise<{
    slug?: string
    copie?: string
    modele?: string
    nouveau?: string
    activite?: string
  }>
}) {
  // Les responsables d'activité entrent ici pour leurs comptes rendus. Ce
  // qu'ils voient et ce qu'ils peuvent enregistrer est limité à leurs
  // activités — ici comme dans la route d'enregistrement.
  const session = await exigerRole("responsable")
  const admin = aLeRole(session, "contenu")
  const { slug, copie, modele, nouveau, activite } = await searchParams

  const toutes = await lireJson<Publication[]>("publications.json")
  const publications = admin
    ? toutes
    : toutes.filter((p) => p.activite && session.activites.includes(p.activite))

  const activites = (await lireJson<ActivityInfo[]>("activities.json"))
    .filter((a) => admin || session.activites.includes(a.slug))
    .map((a) => ({ slug: a.slug, name: a.name }))

  const initiale = slug ? publications.find((p) => p.slug === slug) : undefined
  const rattachement =
    activite && activites.some((a) => a.slug === activite) ? activite : undefined

  let depart: Partial<Publication> | undefined
  if (!initiale && copie) {
    const src = publications.find((p) => p.slug === copie)
    if (src) depart = { ...structuredClone(src), slug: "", titre: `${src.titre} (copie)`, publiee: false }
  } else if (!initiale && modele === "lettre") {
    depart = modeleLettre()
  } else if (!initiale && modele === "compte-rendu") {
    depart = modeleCompteRendu(activites.find((a) => a.slug === rattachement)?.name)
  }
  if (!initiale && rattachement) depart = { ...(depart ?? {}), activite: rattachement }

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
      activites={activites}
      // Un responsable doit toujours rattacher ce qu'il écrit à une activité.
      activiteObligatoire={!admin}
    />
  )
}
