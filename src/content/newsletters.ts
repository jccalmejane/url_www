// Lettres d'information de l'Union.
// Les données vivent dans data/content/newsletters.json, modifiable via
// l'interface d'administration (/admin) ou à la main.
// La première entrée du tableau est affichée in extenso sur la page.
// Lecture à l'exécution (voir activities.ts pour le pourquoi).
import { cache } from "react"
import { lireJson } from "@/lib/content-store"

export type Newsletter = {
  slug: string // ex. "2026-04" — nom de la vignette dans /media/newsletters/
  titre: string
  date: string // affichage, ex. "Avril 2026"
  annee: number
  // Pas de champ « version web » : les liens vers l'ancien prestataire
  // d'emailing contenaient des adresses de courriel personnelles en clair
  // dans l'URL. Le PDF hébergé par le site est la seule archive publiée.
  image?: string
  pdf?: string // archive PDF hébergée sur le site (public/documents/lettres/)
}

export const lireNewsletters = cache(
  async (): Promise<Newsletter[]> => lireJson<Newsletter[]>("newsletters.json")
)

export const lireAnneesNewsletters = cache(async (): Promise<number[]> => [
  ...new Set((await lireNewsletters()).map((n) => n.annee)),
])
