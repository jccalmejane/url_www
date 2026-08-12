import Link from "next/link"
import { CalendarDays } from "lucide-react"
import { events } from "@/content/events"

// Bandeau défilant : synthèse des 3 prochains événements de l'agenda.
export default function EventsTicker() {
  const prochains = events.slice(0, 3)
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
          <CalendarDays className="h-4 w-4 shrink-0" />
          <span className="font-semibold">{ev.date}</span>
          <span>—</span>
          <span>{ev.title}</span>
          <span className="text-muted-foreground">· {ev.place}</span>
        </span>
      ))}
    </div>
  )

  return (
    <Link
      href="/#events"
      aria-label="Voir les prochains événements"
      className="ticker block overflow-hidden border-b border-border bg-white/80 text-primary backdrop-blur"
    >
      <div className="ticker-track flex w-max items-center py-2 text-sm">
        {groupe(false)}
        {groupe(true)}
      </div>
    </Link>
  )
}
