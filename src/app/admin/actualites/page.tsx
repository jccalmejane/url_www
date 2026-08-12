import type { Metadata } from "next"
import { exigerAdmin } from "@/lib/admin-auth"
import { lireJson } from "@/lib/content-store"
import type { UnionEvent } from "@/content/events"
import type { ActivityInfo } from "@/content/activities"
import { AdminActualites } from "./actualites-client"

export const metadata: Metadata = {
  title: "Actualités — Administration",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function AdminActualitesPage() {
  await exigerAdmin()
  const actualites = await lireJson<UnionEvent[]>("events.json")
  const activites = await lireJson<ActivityInfo[]>("activities.json")
  return (
    <AdminActualites
      initiales={actualites}
      activites={activites.map((a) => ({ slug: a.slug, name: a.name }))}
    />
  )
}
