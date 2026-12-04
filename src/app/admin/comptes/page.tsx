import type { Metadata } from "next"
import { emailsSuperConfiguration, exigerRole, lireComptes } from "@/lib/acces"
import { lireJson } from "@/lib/content-store"
import type { ActivityInfo } from "@/content/activities"
import { AdminComptes, type CompteVue } from "./comptes-client"

export const metadata: Metadata = {
  title: "Comptes et droits d'accès — Administration",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function AdminComptesPage() {
  const session = await exigerRole("super")
  const [comptes, activites] = await Promise.all([
    lireComptes(),
    lireJson<ActivityInfo[]>("activities.json"),
  ])
  // Jamais de sel ni d'empreinte de mot de passe côté navigateur
  const vues: CompteVue[] = comptes.map((c) => ({
    id: c.id,
    nom: c.nom,
    role: c.role,
    email: c.email,
    login: c.login,
    aMotDePasse: Boolean(c.hash),
    activites: c.activites ?? [],
    desactive: Boolean(c.desactive),
  }))
  return (
    <AdminComptes
      comptes={vues}
      activites={activites.map((a) => ({ slug: a.slug, name: a.name, suspendue: a.suspendue }))}
      emailsConfiguration={emailsSuperConfiguration()}
      moi={session.compteId}
      secoursMotDePasse={Boolean(process.env.ADMIN_PASSWORD)}
    />
  )
}
