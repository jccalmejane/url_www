import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Camera, FileText, Globe, MapPin, MessageCircle, UserRound } from "lucide-react"
import { lireActivites, lireActiviteParSlug } from "@/content/activities"
import { journalLettres } from "@/content/journal-lettres"
import { lireEvenements } from "@/content/events"
import { lireComptesRendus } from "@/content/comptes-rendus"
import { lirePublicationsDActivite } from "@/content/publications"
import ComptesRendus from "@/components/comptes-rendus"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container, SectionTitle } from "@/components/primitives"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

// Le contenu est relu à l'exécution ; une activité ajoutée après le
// déploiement sera rendue à la demande (dynamicParams vaut true par défaut).
export const revalidate = 60

export async function generateStaticParams() {
  return (await lireActivites()).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const activity = (await lireActiviteParSlug()).get(slug)
  if (!activity) return {}
  return { title: activity.name, description: activity.description }
}

export default async function ActivityPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [parSlug, actualites, comptesRendus, recits] = await Promise.all([
    lireActiviteParSlug(),
    lireEvenements(),
    lireComptesRendus(),
    lirePublicationsDActivite(slug),
  ])
  const activity = parSlug.get(slug)
  if (!activity) notFound()

  // Journal = entrées manuelles + historique extrait des lettres d'information
  const journal = [...activity.journal, ...(journalLettres[activity.slug] ?? [])]

  // Événements = actualités du site associées à l'activité + agenda propre
  const evenements = [
    ...actualites.filter((e) => e.activite === activity.slug),
    ...activity.events,
  ]

  const practicalRows = (
    [
      ["Public", activity.practical?.public],
      ["Animation", activity.practical?.animateur],
      ["Contact", activity.practical?.contact],
      ["Lieu", activity.practical?.lieu],
      ["Cotisation annuelle", activity.practical?.cotisation],
      ["Horaires", activity.practical?.horaires],
      ["À noter", activity.practical?.note],
    ] as [string, string | undefined][]
  ).filter((row): row is [string, string] => Boolean(row[1]))

  return (
    <div id="top" className="min-h-screen text-foreground splash-bg">
      <Header />

      {/* En-tête de l'activité : photo du menu + présentation */}
      <section className="border-b border-border py-12 md:py-16">
        <Container>
          <Link
            href="/#activites"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Toutes les activités
          </Link>
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary">
                Activité
              </p>
              <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
                {activity.name}
              </h1>
              {activity.suspendue && (
                <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
                  Cette activité est suspendue cette saison. Pour tout renseignement,
                  contactez le secrétariat de l’Union.
                </p>
              )}
              <p className="mt-4 whitespace-pre-line text-lg text-muted-foreground">
                {activity.description}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {activity.website && (
                  <Button asChild variant="outline" className="rounded-2xl">
                    <a
                      href={activity.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2"
                    >
                      <Globe className="h-4 w-4" /> Site de la section
                    </a>
                  </Button>
                )}
                {activity.whatsapp ? (
                  <Button
                    asChild
                    className="rounded-2xl bg-[#25D366] text-white hover:bg-[#1DA851]"
                  >
                    <a
                      href={activity.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2"
                    >
                      <MessageCircle className="h-4 w-4" /> Rejoindre le groupe
                      WhatsApp
                    </a>
                  </Button>
                ) : (
                  <p className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-2 text-sm text-muted-foreground">
                    <MessageCircle className="h-4 w-4" /> Groupe WhatsApp : lien
                    à venir
                  </p>
                )}
              </div>
            </div>
            {activity.img && (
              <div className="overflow-hidden rounded-2xl border border-border shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activity.img}
                  alt={activity.name}
                  className="h-64 w-full object-cover md:h-80"
                />
              </div>
            )}
          </div>

          {/* Infos pratiques du Trait d'Union : contact, lieu, cotisation… */}
          {practicalRows.length > 0 && (
            <Card className="mt-10 rounded-2xl">
              <CardHeader>
                <CardTitle>Infos pratiques</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-sm md:grid-cols-2">
                  {practicalRows.map(([label, value]) => (
                    <div key={label}>
                      <dt className="font-semibold text-primary">{label}</dt>
                      <dd className="mt-1 whitespace-pre-line text-muted-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}
        </Container>
      </section>

      {/* Événements propres à l'activité */}
      <section className="border-b border-border bg-muted/30 py-12 md:py-16">
        <Container>
          <SectionTitle
            kicker="Agenda"
            title={`Événements — ${activity.name}`}
            subtitle="Les prochains rendez-vous de cette activité."
          />
          {evenements.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {evenements.map((ev) => (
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
                    {ev.desc && <p>{ev.desc}</p>}
                    {ev.place && (
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" /> {ev.place}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">
              Aucun événement programmé pour le moment — revenez bientôt !
            </p>
          )}
        </Container>
      </section>

      {/* Journal de l'activité : photos et actualités du responsable */}
      <section className="py-12 md:py-16">
        <Container>
          <SectionTitle
            kicker="La vie de l’activité"
            title="Photos & actualités"
            subtitle="Publiées par le responsable de l’activité."
          />
          {journal.length > 0 ? (
            <div className="space-y-8">
              {journal.map((entry) => (
                <Card key={`${entry.date}-${entry.title}`} className="rounded-2xl">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{entry.title}</CardTitle>
                      <div className="text-xs font-semibold text-muted-foreground">
                        {entry.date}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {entry.text && (
                      <p className="text-sm text-muted-foreground">{entry.text}</p>
                    )}
                    {entry.photos && entry.photos.length > 0 && (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {entry.photos.map((src) => (
                          <div
                            key={src}
                            className="overflow-hidden rounded-xl border border-border"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={src}
                              alt={entry.title}
                              className="h-36 w-full object-cover transition-transform duration-300 hover:scale-105"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
              <Camera className="mx-auto mb-3 h-8 w-8 text-primary" />
              <p>
                Le responsable de l’activité publiera bientôt ici des photos et
                des nouvelles de l’atelier.
              </p>
            </div>
          )}

          {/* Comptes rendus composés dans l'éditeur par le responsable :
              une page illustrée par sortie, comme les documents qu'il
              rédigeait jusqu'ici dans un traitement de texte. */}
          {recits.length > 0 && (
            <div className="mt-10">
              <h3 className="mb-4 text-lg font-semibold">Comptes rendus de sorties</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {recits.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/publications/${p.slug}`}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm transition hover:bg-muted"
                  >
                    <span>
                      <span className="block font-medium text-primary">{p.titre}</span>
                      {p.date && (
                        <span className="text-xs text-muted-foreground">{p.date}</span>
                      )}
                    </span>
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Comptes rendus de visites (activités qui en publient) */}
          {comptesRendus[activity.slug] && (
            <ComptesRendus data={comptesRendus[activity.slug]} />
          )}

          {/* Accès à l'espace du responsable d'activité */}
          <p className="mt-8 text-center">
            <Link
              href="/responsable"
              className="inline-flex items-center gap-2 rounded-2xl border border-border bg-white px-4 py-2 text-sm font-medium text-primary shadow-sm hover:bg-muted"
            >
              <UserRound className="h-4 w-4" /> Espace responsable — publier sur
              cette page
            </Link>
          </p>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
