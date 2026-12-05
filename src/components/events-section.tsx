import Link from "next/link"
import { MapPin } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container, SectionTitle } from "@/components/primitives"
import { lireActualitesAffichees } from "@/content/events"
import { lireActiviteParSlug } from "@/content/activities"

export default async function EventsSection() {
  const [actualitesAffichees, activiteParSlug] = await Promise.all([
    lireActualitesAffichees(),
    lireActiviteParSlug(),
  ])

  return (
    <section id="events" className="py-16 md:py-24">
      <Container>
        <SectionTitle
          kicker="Agenda"
          title="Actualités"
          subtitle="Retrouvez ici nos prochains rendez-vous."
        />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {actualitesAffichees.map((ev) => (
            <Card
              key={ev.title}
              className={`rounded-2xl ${ev.image ? "overflow-hidden pt-0" : ""}`}
            >
              {ev.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ev.image}
                  alt={ev.title}
                  className="h-40 w-full object-cover"
                />
              )}
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{ev.title}</CardTitle>
                  <div className="rounded-xl bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    {ev.date}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>{ev.desc}</p>
                {ev.place && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" /> {ev.place}
                  </p>
                )}
                {ev.activite && activiteParSlug.has(ev.activite) && (
                  <p>
                    <Link
                      href={`/activites/${ev.activite}`}
                      className="inline-flex items-center rounded-lg bg-primary/10 px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/20"
                    >
                      {activiteParSlug.get(ev.activite)!.name}
                    </Link>
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  )
}
