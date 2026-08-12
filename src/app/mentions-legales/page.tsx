import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { association } from "@/content/association"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container } from "@/components/primitives"

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions légales du site de l’Union de Rochefort et Longvilliers.",
}

export default function MentionsLegalesPage() {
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
          <div className="prose mx-auto max-w-3xl space-y-8">
            <h1 className="text-3xl font-bold">Mentions légales</h1>

            <div>
              <h2 className="mb-2 text-xl font-semibold">Éditeur du site</h2>
              <p className="text-muted-foreground">
                {association.nomOfficiel}, association régie par la loi du
                1er juillet 1901, fondée le {association.fondation}.
                <br />
                Siège social : {association.siege}
                <br />
                N° RNA : {association.rna} — SIRET : {association.siret}
                <br />
                Contact : {association.email}
              </p>
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">
                Directeur de la publication
              </h2>
              <p className="text-muted-foreground">
                Le président de l’association, Jean-Christophe Calmejane.
              </p>
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">Hébergement</h2>
              <p className="text-muted-foreground">
                {/* À compléter à la mise en ligne (nom, adresse et téléphone
                    de l'hébergeur — ex. Vercel Inc.). */}
                Hébergeur : à préciser lors de la mise en ligne du site.
              </p>
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">
                Propriété intellectuelle
              </h2>
              <p className="text-muted-foreground">
                L’ensemble des contenus de ce site (textes, photographies,
                logos) est la propriété de l’{association.nomOfficiel} ou de
                leurs auteurs respectifs. Toute reproduction sans autorisation
                préalable est interdite.
              </p>
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">Données personnelles</h2>
              <p className="text-muted-foreground">
                Les informations transmises via les formulaires de ce site
                (contact, adhésion) sont destinées exclusivement à
                l’association pour la gestion de ses adhérents et de ses
                activités. Elles ne sont ni cédées ni vendues à des tiers.
                Conformément au Règlement général sur la protection des données
                (RGPD) et à la loi « Informatique et Libertés », vous disposez
                d’un droit d’accès, de rectification et de suppression des
                données vous concernant, que vous pouvez exercer en écrivant à{" "}
                {association.email}.
              </p>
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">Cookies</h2>
              <p className="text-muted-foreground">
                Ce site n’utilise pas de cookies de suivi publicitaire. Seuls
                des cookies techniques strictement nécessaires au
                fonctionnement du site peuvent être déposés.
              </p>
            </div>
          </div>
        </Container>
      </section>
      <Footer />
    </div>
  )
}
