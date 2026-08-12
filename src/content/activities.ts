// Fiches des activités de l'association.
// Les données vivent dans data/content/activities.json, modifiable via
// l'interface d'administration (/admin) ou à la main.
// Le champ `categorie` détermine la pastille de l'accueil (cf. site-data.ts).
import data from "../../data/content/activities.json"

export type ActivityEvent = {
  date: string // affichage court, ex. "14 DÉC"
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
}

export const activities: ActivityInfo[] = data as ActivityInfo[]

export const activityBySlug = new Map(activities.map((a) => [a.slug, a]))
