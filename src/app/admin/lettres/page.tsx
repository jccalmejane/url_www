import type { Metadata } from "next"
import { exigerAdmin } from "@/lib/admin-auth"
import { lireJson } from "@/lib/content-store"
import type { Newsletter } from "@/content/newsletters"
import { AdminLettres } from "./lettres-client"

export const metadata: Metadata = {
  title: "Lettres d'information — Administration",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function AdminLettresPage() {
  await exigerAdmin()
  const lettres = await lireJson<Newsletter[]>("newsletters.json")
  return <AdminLettres initiales={lettres} />
}
