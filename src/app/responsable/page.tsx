import type { Metadata } from "next"
import { aLeRole, exigerRole } from "@/lib/acces"
import { lireJson } from "@/lib/content-store"
import type { ActivityInfo } from "@/content/activities"
import type { Publication } from "@/content/publications"
import { EspaceResponsable } from "./responsable-client"

export const metadata: Metadata = {
  title: "Espace responsable",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

// Un responsable voit ses activités ; un administrateur (contenu ou super)
// peut ouvrir l'espace de n'importe quelle activité (?activite=slug).
export default async function ResponsablePage({
  searchParams,
}: {
  searchParams: Promise<{ activite?: string }>
}) {
  const session = await exigerRole("responsable")
  const { activite: demandee } = await searchParams
  const toutes = await lireJson<ActivityInfo[]>("activities.json")
  const admin = aLeRole(session, "contenu")
  const gerees = admin ? toutes : toutes.filter((a) => session.activites.includes(a.slug))
  const activite = gerees.find((a) => a.slug === demandee) ?? gerees[0]
  if (!activite) {
    return (
      <div className="p-8 text-center text-destructive">
        Aucune activité ne vous est attribuée — contactez le secrétariat.
      </div>
    )
  }
  // Comptes rendus composés dans l'éditeur par blocs, brouillons compris :
  // on est dans l'espace de travail du responsable, pas sur le site public.
  const recits = (await lireJson<Publication[]>("publications.json"))
    .filter((p) => p.activite === activite.slug)
    .map((p) => ({ slug: p.slug, titre: p.titre, date: p.date, publiee: p.publiee }))

  return (
    <EspaceResponsable
      activite={activite}
      choix={gerees.map((a) => ({ slug: a.slug, name: a.name }))}
      admin={admin}
      recits={recits}
    />
  )
}
