import type { Metadata } from "next"
import { exigerResponsable } from "@/lib/responsable-auth"
import { lireJson } from "@/lib/content-store"
import type { ActivityInfo } from "@/content/activities"
import { EspaceResponsable } from "./responsable-client"

export const metadata: Metadata = {
  title: "Espace responsable",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function ResponsablePage() {
  const slug = await exigerResponsable()
  const activites = await lireJson<ActivityInfo[]>("activities.json")
  const activite = activites.find((a) => a.slug === slug)
  if (!activite) {
    return (
      <div className="p-8 text-center text-destructive">
        Activité introuvable — contactez le secrétariat.
      </div>
    )
  }
  return <EspaceResponsable activite={activite} />
}
