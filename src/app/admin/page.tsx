import type { Metadata } from "next"
import Link from "next/link"
import { CalendarDays, FilePlus2, Mail, Palette, Home, ShieldCheck, Users } from "lucide-react"
import { ROLES, aLeRole, exigerRole, type Role } from "@/lib/acces"
import { Card, CardContent } from "@/components/ui/card"
import { AssistantBarre } from "@/components/admin/assistant-barre"
import { DeconnexionBouton } from "./deconnexion-bouton"

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
}

const MENUS: {
  href: string
  icon: typeof Home
  titre: string
  detail: string
  role: Role
}[] = [
  {
    href: "/admin/publications",
    icon: FilePlus2,
    titre: "Composer une publication",
    detail:
      "Rédiger une lettre d'information ou un communiqué avec des blocs (titres, textes, images, boutons) et le publier sur le site.",
    role: "contenu",
  },
  {
    href: "/admin/actualites",
    icon: CalendarDays,
    titre: "Actualités",
    detail: "Ajouter ou supprimer un événement de l'agenda et du bandeau défilant.",
    role: "contenu",
  },
  {
    href: "/admin/lettres",
    icon: Mail,
    titre: "Lettres d'information",
    detail: "Publier une nouvelle lettre (PDF et vignette) ou en retirer une.",
    role: "contenu",
  },
  {
    href: "/admin/activites",
    icon: Palette,
    titre: "Activités",
    detail: "Ajouter, modifier ou suspendre une activité (photo, descriptif, infos pratiques).",
    role: "contenu",
  },
  {
    href: "/responsable",
    icon: Users,
    titre: "Espaces des activités",
    detail: "Publier photos, actualités et événements sur la page de n'importe quelle activité.",
    role: "contenu",
  },
  {
    href: "/admin/comptes",
    icon: ShieldCheck,
    titre: "Comptes et droits d'accès",
    detail: "Ajouter des administrateurs et des responsables d'activité, choisir leur niveau d'accès.",
    role: "super",
  },
]

export default async function AdminPage() {
  const session = await exigerRole("contenu")
  return (
    <div className="min-h-svh bg-muted/30 p-4 md:p-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Administration du site</h1>
            <p className="text-sm text-muted-foreground">
              Connecté : {session.nom} — {ROLES[session.role].label}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-muted"
            >
              <Home className="h-4 w-4" /> Voir le site
            </Link>
            <DeconnexionBouton />
          </div>
        </div>
        <AssistantBarre />

        <div className="grid grid-cols-1 gap-4">
          {MENUS.filter((m) => aLeRole(session, m.role)).map((m) => (
            <Link key={m.href} href={m.href}>
              <Card className="rounded-2xl transition-shadow hover:shadow-md">
                <CardContent className="flex items-center gap-4 py-5">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                    <m.icon className="h-6 w-6 text-primary" />
                  </span>
                  <div>
                    <div className="text-lg font-semibold">{m.titre}</div>
                    <div className="text-sm text-muted-foreground">{m.detail}</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          Les modifications sont visibles immédiatement sur le site. En cas de
          doute, contactez le secrétariat avant de supprimer un contenu.
        </p>
      </div>
    </div>
  )
}
