import type { Metadata } from "next"
import { exigerAdmin } from "@/lib/admin-auth"
import { lireJson } from "@/lib/content-store"
import type { ActivityInfo } from "@/content/activities"
import { AdminActivites } from "./activites-client"

export const metadata: Metadata = {
  title: "Activités — Administration",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function AdminActivitesPage() {
  await exigerAdmin()
  const activites = await lireJson<ActivityInfo[]>("activities.json")
  return <AdminActivites initiales={activites} />
}
