import type { Metadata } from "next"
import Link from "next/link"
import { FileText } from "lucide-react"
import { lirePublicationsPubliees } from "@/content/publications"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container, SectionTitle } from "@/components/primitives"
import { Card, CardContent } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Publications",
  description: "Les publications de l’Union de Rochefort et Longvilliers.",
}

export const revalidate = 60

export default async function PublicationsPage() {
  const publicationsPubliees = await lirePublicationsPubliees()

  return (
    <div id="top" className="min-h-screen text-foreground splash-bg">
      <Header />
      <section className="py-12 md:py-16">
        <Container>
          <SectionTitle
            kicker="À lire"
            title="Publications"
            subtitle="Les communications de l’association."
          />
          {publicationsPubliees.length > 0 ? (
            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
              {publicationsPubliees.map((p) => {
                const image = p.blocs.find((b) => b.type === "image")
                return (
                  <Link key={p.slug} href={`/publications/${p.slug}`}>
                    <Card className="h-full overflow-hidden rounded-2xl p-0 transition-shadow hover:shadow-md">
                      {image && image.type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={image.src} alt="" className="h-36 w-full object-cover" />
                      ) : (
                        <div className="flex h-36 w-full items-center justify-center bg-primary/10">
                          <FileText className="h-8 w-8 text-primary/60" />
                        </div>
                      )}
                      <CardContent className="p-4">
                        {p.date && (
                          <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                            {p.date}
                          </div>
                        )}
                        <div className="mt-1 font-semibold leading-snug">{p.titre}</div>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">
              Aucune publication pour le moment.
            </p>
          )}
        </Container>
      </section>
      <Footer />
    </div>
  )
}
