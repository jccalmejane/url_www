import type { Metadata } from "next"
import Link from "next/link"
import { FileText, Landmark, ScrollText, Users } from "lucide-react"
import {
  association,
  bureau,
  comptesRendusAg,
  conseilAdministration,
  edito,
  responsabilites,
  sectionsAutonomes,
} from "@/content/association"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { Container, SectionTitle } from "@/components/primitives"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Vie de l’asso",
  description:
    "L'édito du président, l'organigramme, les comptes rendus d'assemblée générale et l'histoire de l'Union de Rochefort et Longvilliers.",
}

export default function VieDeLAssoPage() {
  return (
    <div id="top" className="min-h-screen text-foreground splash-bg">
      <Header />

      {/* Édito */}
      <section className="border-b border-border py-16 md:py-20">
        <Container>
          <SectionTitle
            kicker={edito.saison}
            title="L’édito du président"
            subtitle="Extrait du bulletin « Le Trait d’Union »."
          />
          <Card className="mx-auto max-w-6xl rounded-2xl">
            <CardContent className="pt-6 text-muted-foreground">
              <div className="gap-10 space-y-4 md:columns-2 lg:columns-3">
                {edito.paragraphes.map((p, i) => (
                  <p key={i} className="break-inside-avoid">
                    {p}
                  </p>
                ))}
              </div>
              <p className="pt-4 text-right font-semibold text-foreground">
                {edito.auteur}
                <span className="block text-sm font-normal text-muted-foreground">
                  {edito.fonction}
                </span>
              </p>
            </CardContent>
          </Card>
        </Container>
      </section>

      {/* Organigramme */}
      <section className="border-b border-border bg-muted/30 py-16 md:py-20">
        <Container>
          <SectionTitle
            kicker="Organigramme"
            title="Les instances de l’Union"
            subtitle="Bureau, conseil d’administration, responsabilités et sections autonomes."
          />

          {/* Bureau */}
          <h3 className="mb-4 text-center text-xl font-semibold">Bureau</h3>
          <div className="mx-auto mb-12 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {bureau.map((m) => (
              <Card key={m.name} className="rounded-2xl">
                <CardContent className="flex flex-col items-center gap-2 pt-6 text-center">
                  {m.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.photo}
                      alt={m.name}
                      className="h-24 w-24 rounded-2xl border border-border object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-24 w-24 items-center justify-center rounded-2xl bg-primary/10">
                      <Users className="h-10 w-10 text-primary" />
                    </span>
                  )}
                  <div className="font-semibold leading-tight">{m.name}</div>
                  <div className="text-sm text-muted-foreground">{m.role}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Conseil d'administration */}
          <h3 className="mb-4 text-center text-xl font-semibold">
            Conseil d’administration
          </h3>
          <Card className="mx-auto mb-12 max-w-4xl rounded-2xl">
            <CardContent className="pt-6">
              <ul className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                {conseilAdministration.map((m) => (
                  <li key={m.name} className="text-sm">
                    <span className="font-medium">{m.name}</span>
                    {m.role && (
                      <span className="block text-muted-foreground">
                        {m.role}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Responsabilités transversales */}
          <h3 className="mb-4 text-center text-xl font-semibold">
            Les responsabilités
          </h3>
          <div className="mx-auto mb-12 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {responsabilites.map((groupe) => (
              <Card key={groupe.titre} className="rounded-2xl">
                <CardHeader>
                  <CardTitle className="text-lg">{groupe.titre}</CardTitle>
                  {groupe.missions && (
                    <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                      {groupe.missions.map((mission) => (
                        <li key={mission}>{mission}</li>
                      ))}
                    </ul>
                  )}
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm font-medium">
                    {groupe.membres.map((m) => (
                      <li key={m.name}>{m.name}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Sections autonomes */}
          <h3 className="mb-2 text-center text-xl font-semibold">
            Les sections autonomes
          </h3>
          <p className="mx-auto mb-4 max-w-2xl text-center text-sm text-muted-foreground">
            Elles conduisent leur activité et présentent elles-mêmes leur bilan
            à l’assemblée générale.
          </p>
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
            {sectionsAutonomes.map((groupe) => (
              <Card key={groupe.titre} className="rounded-2xl">
                <CardHeader>
                  <CardTitle className="text-lg">{groupe.titre}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm font-medium">
                    {groupe.membres.map((m) => (
                      <li key={m.name}>{m.name}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* Comptes rendus d'AG */}
      <section className="border-b border-border py-16 md:py-20">
        <Container>
          <SectionTitle
            kicker="Transparence"
            title="Documents de l’association"
            subtitle="Les statuts et les comptes rendus d’assemblée générale, à disposition des adhérents."
          />

          {/* Statuts et règlement intérieur */}
          <div className="mx-auto mb-8 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
            <Link
              href="/vie-de-lasso/statuts"
              className="flex items-center gap-3 rounded-2xl border border-border p-4 transition-colors hover:bg-muted"
            >
              <ScrollText className="h-6 w-6 shrink-0 text-primary" />
              <div>
                <div className="font-medium">Statuts de l’Union</div>
                <div className="text-sm text-muted-foreground">
                  Texte intégral — version votée en AG du 13 octobre 2018
                </div>
              </div>
            </Link>
            <Link
              href="/vie-de-lasso/reglement-interieur"
              className="flex items-center gap-3 rounded-2xl border border-border p-4 transition-colors hover:bg-muted"
            >
              <ScrollText className="h-6 w-6 shrink-0 text-primary" />
              <div>
                <div className="font-medium">Règlement intérieur</div>
                <div className="text-sm text-muted-foreground">
                  Texte intégral — approuvé le 13 octobre 2012
                </div>
              </div>
            </Link>
          </div>
          {comptesRendusAg.length > 0 ? (
            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
              {comptesRendusAg.map((cr) => (
                <a
                  key={cr.fichier}
                  href={cr.fichier}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-2xl border border-border p-4 transition-colors hover:bg-muted"
                >
                  <FileText className="h-6 w-6 shrink-0 text-primary" />
                  <div>
                    <div className="font-medium">{cr.titre}</div>
                    <div className="text-sm text-muted-foreground">{cr.date}</div>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
              <FileText className="mx-auto mb-3 h-8 w-8 text-primary" />
              <p>
                Les comptes rendus seront publiés ici après chaque assemblée
                générale. Prochaine AG : samedi 21 novembre 2026, salle de la
                Ferme à Longvilliers.
              </p>
            </div>
          )}
        </Container>
      </section>

      {/* Histoire et identité */}
      <section className="py-16 md:py-20">
        <Container>
          <SectionTitle
            kicker="Un siècle d’histoire"
            title="L’Union en quelques repères"
          />
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                    <ScrollText className="h-5 w-5 text-primary" />
                  </span>
                  1925 — La fondation
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                L’association est fondée le {association.fondation} sous le nom
                « L’Union de la Jeunesse de Rochefort-en-Yvelines et
                Longvilliers », avec pour but de « grouper la jeunesse, lui
                procurer de saines distractions par des réunions amicales,
                concerts, bals de société » ({association.joCreation}).
              </CardContent>
            </Card>
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                    <Landmark className="h-5 w-5 text-primary" />
                  </span>
                  Aujourd’hui
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Devenue « {association.nomOfficiel} » en 2012, l’association
                loi 1901 fête ses 100 ans. Elle développe les activités
                artistiques, culturelles et sportives des communes de
                Rochefort-en-Yvelines et de Longvilliers. Siège social :{" "}
                {association.siege}.
              </CardContent>
            </Card>
          </div>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            <Link href="/mentions-legales" className="text-primary hover:underline">
              Mentions légales du site
            </Link>
          </p>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
