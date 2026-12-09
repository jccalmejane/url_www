// Fiches des activités de l'association.
// Les données vivent dans data/content/activities.json, modifiable via
// l'interface d'administration (/admin) ou à la main.
// Le champ `categorie` détermine la pastille de l'accueil (cf. site-data.ts).
//
// Lecture à l'exécution, et non à la compilation : c'est ce qui permet à une
// modification faite dans l'administration d'apparaître sur le site sans
// redéploiement. `cache` mémorise le résultat pour la durée d'un seul rendu,
// de sorte que dix composants qui demandent les activités ne provoquent
// qu'une lecture.
import { cache } from "react"
import { lireJson } from "@/lib/content-store"

export type ActivityEvent = {
  date: string // affichage court, ex. "14 DÉC" — libre
  quand?: string // la vraie date, "AAAA-MM-JJ" (voir UnionEvent.quand).
  // Une sortie passée reste sur la page de l'activité — c'est la trace de la
  // saison — mais quitte les actualités de l'accueil au bout de trois
  // semaines (src/lib/peremption.ts).
  title: string
  desc?: string
  place?: string
  image?: string // photo facultative
}

export type JournalEntry = {
  date: string // ex. "Juin 2026"
  title: string
  text?: string
  photos?: string[] // chemins sous /public
}

export type ActivityPractical = {
  public?: string
  animateur?: string
  contact?: string
  lieu?: string
  cotisation?: string
  horaires?: string
  note?: string
}

export type ActivityInfo = {
  slug: string // identifiant dans l'adresse de la page, ex. /activites/piano
  name: string
  categorie: string // une des catégories de site-data.ts
  img?: string
  description: string
  practical?: ActivityPractical
  whatsapp?: string // lien d'invitation du groupe WhatsApp
  website?: string // site propre de la section
  events: ActivityEvent[]
  journal: JournalEntry[]
  // Activité suspendue (ex. faute d'inscrits) : masquée de l'accueil, des
  // actualités et de la recherche ; sa page reste accessible avec un bandeau.
  // Réactivable depuis /admin/activites.
  suspendue?: boolean
}

export const lireActivites = cache(
  async (): Promise<ActivityInfo[]> => lireJson<ActivityInfo[]>("activities.json")
)

export const lireActiviteParSlug = cache(async (): Promise<Map<string, ActivityInfo>> => {
  const activites = await lireActivites()
  return new Map(activites.map((a) => [a.slug, a]))
})

export const lireActivitesActives = cache(async (): Promise<ActivityInfo[]> =>
  (await lireActivites()).filter((a) => !a.suspendue)
)
