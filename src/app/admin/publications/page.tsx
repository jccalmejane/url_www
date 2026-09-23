import type { Metadata } from "next"
import { exigerAdmin } from "@/lib/admin-auth"
import { lireJson } from "@/lib/content-store"
import type { Publication } from "@/content/publications"
import { EditeurPublication } from "./editeur-client"

export const metadata: Metadata = {
  title: "Composer une publication — Administration",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function AdminPublicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>
}) {
  await exigerAdmin()
  const { slug } = await searchParams
  const publications = await lireJson<Publication[]>("publications.json")
  const initiale = slug ? publications.find((p) => p.slug === slug) : undefined
  return <EditeurPublication publications={publications} initiale={initiale} />
}
