/**
 * La règle de péremption des actualités, à un seul endroit.
 *
 * Décidée le 8 décembre 2026 : une actualité dépassée depuis plus de trois
 * semaines n'a plus rien à faire sur le site. Elle disparaît de l'accueil, et
 * si elle vient de l'agenda général elle est archivée par la routine
 * quotidienne (§ 2.3 des spécifications).
 *
 * Trois semaines, et non « le lendemain » : une sortie qui vient d'avoir lieu
 * intéresse encore les adhérents qui n'ont pas pu venir, et laisse le temps
 * d'en publier le compte rendu.
 *
 * ⚠️ Le champ qui fait foi est `quand` (une vraie date, « 2026-11-21 »), pas
 * le libellé affiché (« 21 NOV »), qui est du texte libre sans année. Une
 * entrée sans `quand` n'est JAMAIS considérée comme dépassée : on préfère
 * laisser traîner une vieille actualité que d'en effacer une à venir.
 */

export const SEMAINES_DE_GRACE = 3
const MS_PAR_JOUR = 24 * 60 * 60 * 1000

export type AvecDate = { quand?: string }

/** Minuit, en temps local, du jour à partir duquel une actualité est retirée. */
export function limiteDePeremption(maintenant: Date = new Date()): Date {
  const limite = new Date(maintenant)
  limite.setHours(0, 0, 0, 0)
  limite.setTime(limite.getTime() - SEMAINES_DE_GRACE * 7 * MS_PAR_JOUR)
  return limite
}

/** Lit « 2026-11-21 » en date locale. `new Date(s)` lirait de l'UTC. */
export function lireQuand(quand: string | undefined): Date | null {
  const m = quand?.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

/** Vrai si l'événement a eu lieu il y a plus de trois semaines. */
export function estDepassee(ev: AvecDate, maintenant: Date = new Date()): boolean {
  const d = lireQuand(ev.quand)
  if (!d) return false // date inconnue : dans le doute, on garde
  return d.getTime() < limiteDePeremption(maintenant).getTime()
}

/** Les actualités encore d'actualité. */
export function sansPerimees<T extends AvecDate>(
  evenements: T[],
  maintenant: Date = new Date()
): T[] {
  return evenements.filter((ev) => !estDepassee(ev, maintenant))
}

/** Libellé par défaut, ex. « SAM 5 DÉC 2026 », à partir d'une vraie date. */
const JOURS = ["DIM", "LUN", "MAR", "MER", "JEU", "VEN", "SAM"]
const MOIS = [
  "JANV", "FÉVR", "MARS", "AVR", "MAI", "JUIN",
  "JUIL", "AOÛT", "SEPT", "OCT", "NOV", "DÉC",
]

export function libelleDepuisQuand(quand: string): string {
  const d = lireQuand(quand)
  if (!d) return quand
  return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`
}
