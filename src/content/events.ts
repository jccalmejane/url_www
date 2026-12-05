// Actualités / événements de la section « Agenda ».
// Les données vivent dans data/content/events.json, modifiable via
// l'interface d'administration (/admin) ou à la main.
// Lecture à l'exécution (voir activities.ts pour le pourquoi).
import { cache } from "react"
import { lireJson } from "@/lib/content-store"
import { lireActiviteParSlug } from "./activities"

export type UnionEvent = {
  date: string // affichage court, ex. "12 OCT"
  title: string
  desc: string
  place: string
  activite?: string // slug de l'activité associée (ex. "culture-et-decouvertes")
  image?: string // photo facultative (public/media/actualites/…)
}

export const lireEvenements = cache(
  async (): Promise<UnionEvent[]> => lireJson<UnionEvent[]>("events.json")
)

// ——— Règle : les événements de Culture et Découvertes sont automatiquement
// repris dans les actualités de l'accueil et le bandeau défilant. ———
const ACTIVITES_DANS_ACTUS = ["culture-et-decouvertes"]

const MOIS_ORDRE: Record<string, number> = {
  JAN: 0, JANV: 0, FEV: 1, FÉV: 1, FEVR: 1, FÉVR: 1, MARS: 2, AVR: 3, MAI: 4,
  JUIN: 5, JUIL: 6, AOUT: 7, AOÛT: 7, SEPT: 8, OCT: 9, NOV: 10, DEC: 11, DÉC: 11,
}

// "JEU 24 SEPT 2026", "26-27 SEPT", "21 NOV"… → date approximative pour le tri.
// Sans année, on suppose la prochaine occurrence à venir.
function cleDeTri(date: string): number {
  const n = date.toUpperCase()
  const jour = Number(n.match(/(\d{1,2})/)?.[1] ?? 15)
  const mois = Object.keys(MOIS_ORDRE).find((m) => n.includes(m))
  if (mois === undefined) return Number.MAX_SAFE_INTEGER // inconnu → à la fin
  const annee = Number(n.match(/(20\d\d)/)?.[1] ?? 0)
  const maintenant = new Date()
  const a =
    annee ||
    (MOIS_ORDRE[mois] >= maintenant.getMonth()
      ? maintenant.getFullYear()
      : maintenant.getFullYear() + 1)
  return new Date(a, MOIS_ORDRE[mois], jour).getTime()
}

// Actualités générales + événements des activités listées, triés par date.
export const lireActualitesAffichees = cache(async (): Promise<UnionEvent[]> => {
  const [evenements, parSlug] = await Promise.all([
    lireEvenements(),
    lireActiviteParSlug(),
  ])
  return [
    ...evenements,
    ...ACTIVITES_DANS_ACTUS.flatMap((slug) => {
      const a = parSlug.get(slug)
      if (a?.suspendue) return []
      return (a?.events ?? []).map((ev) => ({
        date: ev.date,
        title: ev.title,
        desc: ev.desc ?? "",
        place: ev.place ?? "",
        activite: slug,
        ...(ev.image ? { image: ev.image } : {}),
      }))
    }),
  ].sort((x, y) => cleDeTri(x.date) - cleDeTri(y.date))
})
