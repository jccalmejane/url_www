import type { Metadata } from "next"
import { aLeRole, exigerRole } from "@/lib/acces"
import { lireJson } from "@/lib/content-store"
import type { ActivityInfo } from "@/content/activities"
import { AdminActivites } from "./activites-client"

export const metadata: Metadata = {
  title: "Activités — Administration",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function AdminActivitesPage() {
  const session = await exigerRole("contenu")
  const activites = await lireJson<ActivityInfo[]>("activities.json")
  return <AdminActivites initiales={activites} peutSupprimer={aLeRole(session, "super")} />
}
