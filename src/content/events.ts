// Actualités / événements de la section « Agenda ».
// Les données vivent dans data/content/events.json, modifiable via
// l'interface d'administration (/admin) ou à la main.
import data from "../../data/content/events.json"

export type UnionEvent = {
  date: string // affichage court, ex. "12 OCT"
  title: string
  desc: string
  place: string
  activite?: string // slug de l'activité associée (ex. "culture-et-decouvertes")
  image?: string // photo facultative (public/media/actualites/…)
}

export const events: UnionEvent[] = data
