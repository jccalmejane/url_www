import type { Metadata } from "next"
import { Download, ExternalLink, FileText, Mail } from "lucide-react"
import { lireNewsletters } from "@/content/newsletters"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container, SectionTitle } from "@/components/primitives"
import { Card, CardContent } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Lettres d’information",
  description:
    "Toutes les lettres d'information de l'Union de Rochefort et Longvilliers.",
}

export const revalidate = 60

export default async function NewslettersPage() {
  const newsletters = await lireNewsletters()
  const latest = newsletters[0]
  const rest = newsletters.slice(1)
  const annees = [...new Set(rest.map((n) => n.annee))]

  return (
    <div id="top" className="min-h-screen text-foreground splash-bg">
      <Header />
      <section className="py-16 md:py-20">
        <Container>
          <SectionTitle
            kicker="La vie de l’Union, tous les deux mois"
            title="Lettres d’information"
            subtitle="Retrouvez toutes les lettres envoyées à nos adhérents. Pour les recevoir par courriel, écrivez-nous à secretariat@union-rochefort-longvilliers.com."
          />

          {/* La dernière lettre, affichée in extenso */}
          {latest?.pdf && (
            <div className="mb-16">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-2xl font-bold">
                  <span className="text-primary">{latest.date}</span> — la
                  dernière lettre
                </h3>
                <div className="flex items-center gap-2 text-sm">
                  <a
                    href={latest.pdf}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-3 py-1.5 font-medium text-primary shadow-sm hover:bg-muted"
                  >
                    <FileText className="h-4 w-4" /> Ouvrir le PDF
                  </a>
                  <a
                    href={latest.pdf}
                    download={`Lettre-Union-${latest.slug}.pdf`}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 font-medium text-white shadow-sm hover:bg-primary/90"
                  >
                    <Download className="h-4 w-4" /> Télécharger
                  </a>
                  {latest.url && (
                    <a
                      href={latest.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-3 py-1.5 font-medium text-primary shadow-sm hover:bg-muted"
                    >
                      <ExternalLink className="h-4 w-4" /> Version web
                    </a>
                  )}
                </div>
              </div>
              <object
                data={`${latest.pdf}#toolbar=0&navpanes=0`}
                type="application/pdf"
                className="h-[60vh] w-full rounded-2xl border border-border bg-white md:h-[80vh]"
                aria-label={`${latest.titre} — ${latest.date}`}
              >
                {/* Repli si le navigateur ne sait pas afficher le PDF (mobile) */}
                <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-muted-foreground">
                  <FileText className="h-10 w-10 text-primary" />
                  <p>
                    Votre navigateur ne peut pas afficher la lettre ici.{" "}
                    <a
                      href={latest.pdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      Ouvrir la lettre ({latest.date})
                    </a>
                  </p>
                </div>
              </object>
            </div>
          )}

          <h3 className="mb-6 text-2xl font-bold">Les lettres précédentes</h3>
          {annees.map((annee) => (
            <div key={annee} className="mb-12">
              <h3 className="mb-4 text-2xl font-bold text-primary">{annee}</h3>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {rest
                  .filter((n) => n.annee === annee)
                  .map((n) => (
                    <div
                      key={n.slug}
                      className={`group relative ${n.url || n.pdf ? "" : "opacity-80"}`}
                    >
                      <Card className="h-full overflow-hidden rounded-2xl p-0 transition-shadow group-hover:shadow-lg">
                        {n.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={n.image}
                            alt={`${n.titre} — ${n.date}`}
                            className="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-40 w-full items-center justify-center bg-gradient-to-br from-primary/15 to-accent/20">
                            <Mail className="h-10 w-10 text-primary/50" />
                          </div>
                        )}
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                            {n.date}
                          </div>
                          <div className="mt-1 font-semibold leading-snug">
                            {n.titre}
                          </div>
                          <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
                            {/* Lien principal : le PDF hébergé par le site
                                (indépendant du prestataire d'emailing) */}
                            {n.pdf || n.url ? (
                              /* Lien « étiré » : rend toute la carte cliquable */
                              <a
                                href={n.pdf ?? n.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-primary after:absolute after:inset-0 hover:underline"
                              >
                                Lire la lettre{" "}
                                <FileText className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span>Archive en ligne indisponible</span>
                            )}
                            {n.pdf && (
                              <a
                                href={n.pdf}
                                download={`Lettre-Union-${n.slug}.pdf`}
                                className="relative z-10 inline-flex items-center gap-1 rounded-lg border border-border px-2 py-0.5 text-xs font-medium text-primary hover:bg-muted"
                              >
                                <Download className="h-3.5 w-3.5" /> Télécharger
                              </a>
                            )}
                            {n.pdf && n.url && (
                              <a
                                href={n.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="relative z-10 inline-flex items-center gap-1 rounded-lg border border-border px-2 py-0.5 text-xs font-medium hover:bg-muted"
                              >
                                <ExternalLink className="h-3.5 w-3.5" /> Version
                                web
                              </a>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </Container>
      </section>
      <Footer />
    </div>
  )
}
