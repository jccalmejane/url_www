import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { reglementInterieur, reglementMeta } from "@/content/reglement-interieur"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container } from "@/components/primitives"

export const metadata: Metadata = {
  title: "Règlement intérieur",
  description:
    "Règlement intérieur de l'Union de Rochefort et Longvilliers — texte intégral, approuvé le 13 octobre 2012.",
}

export default function ReglementInterieurPage() {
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
            <h1 className="text-3xl font-bold sm:text-4xl">
              Règlement intérieur
            </h1>

            <div className="mt-10 space-y-8">
              {reglementInterieur.map((a) => (
                <div key={a.titre}>
                  <h2 className="mb-2 text-xl font-semibold">{a.titre}</h2>
                  <p className="whitespace-pre-line text-muted-foreground">
                    {a.texte}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-10 text-right font-semibold">
              {reglementMeta.approbation}
              <span className="block text-sm font-normal text-muted-foreground">
                {reglementMeta.signataire}
              </span>
            </p>

            <p className="mt-8 text-sm text-muted-foreground">
              Voir aussi :{" "}
              <Link
                href="/vie-de-lasso/statuts"
                className="text-primary hover:underline"
              >
                les statuts de l’Union
              </Link>
            </p>
          </div>
        </Container>
      </section>
      <Footer />
    </div>
  )
}
