// Actualités / événements de la section « Agenda ».
// Les données vivent dans data/content/events.json, modifiable via
// l'interface d'administration (/admin) ou à la main.
// Lecture à l'exécution (voir activities.ts pour le pourquoi).
import { cache } from "react"
import { lireJson } from "@/lib/content-store"
import { lireQuand, sansPerimees } from "@/lib/peremption"
import { lireActiviteParSlug } from "./activities"

export type UnionEvent = {
  date: string // affichage court, ex. "12 OCT" — libre, peut dire "26-27 SEPT"
  quand?: string // la vraie date, "AAAA-MM-JJ" : c'est elle qui fait foi pour
  // le tri et pour la péremption (src/lib/peremption.ts). Pour un événement
  // sur plusieurs jours, son dernier jour. Facultative pour les anciennes
  // entrées, obligatoire à la saisie depuis le 8 décembre 2026.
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

// Clé de tri d'un événement. On se fie à `quand` dès qu'elle est là ; sinon on
// retombe sur la lecture approximative du libellé, ci-dessous.
function cleDeTri(ev: UnionEvent): number {
  const vraie = lireQuand(ev.quand)
  return vraie ? vraie.getTime() : cleApprochee(ev.date)
}

// "JEU 24 SEPT 2026", "26-27 SEPT", "21 NOV"… → date approximative pour le tri.
// Sans année, on suppose la prochaine occurrence à venir : c'est un pis-aller
// pour les entrées d'avant le champ `quand`, et la raison pour laquelle la
// péremption ne se fie jamais au libellé.
function cleApprochee(date: string): number {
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
//
// Ce qui est dépassé depuis plus de trois semaines ne s'affiche plus : la
// section s'appelle « Retrouvez ici nos prochains rendez-vous ». Pour l'agenda
// général, la routine quotidienne archive en plus l'entrée ; pour les sorties
// d'activité, elle reste sur la page de l'activité, où elle a sa place.
export const lireActualitesAffichees = cache(async (): Promise<UnionEvent[]> => {
  const [evenements, parSlug] = await Promise.all([
    lireEvenements(),
    lireActiviteParSlug(),
  ])
  return sansPerimees([
    ...evenements,
    ...ACTIVITES_DANS_ACTUS.flatMap((slug) => {
      const a = parSlug.get(slug)
      if (a?.suspendue) return []
      return (a?.events ?? []).map((ev) => ({
        date: ev.date,
        ...(ev.quand ? { quand: ev.quand } : {}),
        title: ev.title,
        desc: ev.desc ?? "",
        place: ev.place ?? "",
        activite: slug,
        ...(ev.image ? { image: ev.image } : {}),
      }))
    }),
  ]).sort((x, y) => cleDeTri(x) - cleDeTri(y))
})
