import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { publicationsPubliees, publicationBySlug } from "@/content/publications"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container } from "@/components/primitives"
import PublicationRendu from "@/components/publication-render"

export function generateStaticParams() {
  return publicationsPubliees.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const p = publicationBySlug.get(slug)
  return p ? { title: p.titre } : {}
}

export default async function PublicationPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const publication = publicationBySlug.get(slug)
  if (!publication || !publication.publiee) notFound()

  return (
    <div id="top" className="min-h-screen text-foreground splash-bg">
      <Header />
      <section className="py-12 md:py-16">
        <Container>
          <Link
            href="/publications"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Toutes les publications
          </Link>
          <article className="mx-auto max-w-3xl">
            <header className="mb-8 text-center">
              {publication.date && (
                <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary">
                  {publication.date}
                </p>
              )}
              <h1 className="text-3xl font-bold sm:text-4xl">{publication.titre}</h1>
            </header>
            <PublicationRendu blocs={publication.blocs} theme={publication.theme} />
          </article>
        </Container>
      </section>
      <Footer />
    </div>
  )
}
