import Link from "next/link"
import { CalendarDays } from "lucide-react"
import { lireActualitesAffichees } from "@/content/events"

// Bandeau défilant : synthèse des 3 prochains événements de l'agenda
// (actualités générales + événements de Culture et Découvertes).
export default async function EventsTicker() {
  const prochains = (await lireActualitesAffichees()).slice(0, 3)
  if (prochains.length === 0) return null

  // Le contenu est dupliqué (2 moitiés identiques) pour un défilement
  // continu sans coupure ; la seconde copie est masquée aux lecteurs d'écran.
  const groupe = (ariaHidden: boolean) => (
    <div className="flex items-center" aria-hidden={ariaHidden || undefined}>
      {prochains.map((ev) => (
        <span
          key={ev.title}
          className="inline-flex items-center gap-2 whitespace-nowrap pr-16"
        >
          <CalendarDays className="h-5 w-5 shrink-0" />
          <span className="font-bold">{ev.date}</span>
          <span>—</span>
          <span>{ev.title}</span>
          <span className="text-white/75">· {ev.place}</span>
        </span>
      ))}
    </div>
  )

  return (
    <Link
      href="/#events"
      aria-label="Voir les prochains événements"
      className="ticker block overflow-hidden border-b border-border bg-accent/80 text-white backdrop-blur-sm"
    >
      <div className="ticker-track flex w-max items-center py-2.5 text-base md:text-lg">
        {groupe(false)}
        {groupe(true)}
      </div>
    </Link>
  )
}
