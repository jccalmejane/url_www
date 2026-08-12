import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { statuts, statutsMeta } from "@/content/statuts"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container } from "@/components/primitives"

export const metadata: Metadata = {
  title: "Statuts de l’Union",
  description:
    "Statuts de l'Union de Rochefort et Longvilliers — texte intégral, version votée en assemblée générale du 13 octobre 2018.",
}

export default function StatutsPage() {
  return (
    <div id="top" className="min-h-screen text-foreground splash-bg">
      <Header />
      <section className="py-16 md:py-20">
        <Container>
          <Link
            href="/vie-de-lasso"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Vie de l’asso
          </Link>
          <div className="mx-auto max-w-3xl">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary">
              Union de Rochefort et Longvilliers
            </p>
            <h1 className="text-3xl font-bold sm:text-4xl">Statuts</h1>
            <p className="mt-4 rounded-2xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              {statutsMeta.version}
            </p>

            <div className="mt-10 space-y-8">
              {statuts.map((a) => (
                <div key={a.titre}>
                  <h2 className="mb-2 text-xl font-semibold">{a.titre}</h2>
                  <p className="whitespace-pre-line text-muted-foreground">
                    {a.texte}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-10 text-right font-semibold">
              {statutsMeta.lieuDate}
              <span className="block text-sm font-normal text-muted-foreground">
                {statutsMeta.signataire}
              </span>
            </p>

            <p className="mt-8 text-sm text-muted-foreground">
              Voir aussi :{" "}
              <Link
                href="/vie-de-lasso/reglement-interieur"
                className="text-primary hover:underline"
              >
                le règlement intérieur de l’Union
              </Link>
            </p>
          </div>
        </Container>
      </section>
      <Footer />
    </div>
  )
}
