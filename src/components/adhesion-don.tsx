import { CheckCircle2, CreditCard, Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container, SectionTitle } from "@/components/primitives"

// Lien de paiement en ligne AssoConnect (CB, 3D Secure) de l'Union.
// Décision : AssoConnect reste l'outil d'adhésion/paiement. Le jour où le
// domaine union-rochefort-longvilliers.fr bascule vers ce site, AssoConnect
// passera sur une sous-adresse et cette URL devra être mise à jour.
const PAIEMENT_EN_LIGNE_URL =
  "https://www.union-rochefort-longvilliers.fr/page/1085044-paiement-en-ligne-par-cb"

const TARIFS = [
  { label: "Adulte", prix: "25 €" },
  { label: "2ᵉ personne du couple", prix: "12 €" },
  { label: "Jeune (-18 ans) et étudiant (-25 ans)", prix: "8 €" },
]

export default function AdhesionDon() {
  return (
    <section id="adhesion" className="py-16 md:py-24">
      <Container>
        <SectionTitle
          kicker="Nous rejoindre"
          title="Adhésion & Don"
          subtitle="Pour vous inscrire, il vous est demandé de régler d'une part l'adhésion à l'Union, d'autre part la cotisation à vos activités."
        />
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Adhésion 2026-2027</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {TARIFS.map((t) => (
                  <div
                    key={t.label}
                    className="flex items-center justify-between rounded-xl border border-border p-3"
                  >
                    <div className="text-sm font-medium">{t.label}</div>
                    <div className="text-xl font-bold">{t.prix}</div>
                  </div>
                ))}
              </div>
              <Button asChild className="w-full rounded-2xl">
                <a
                  href={PAIEMENT_EN_LIGNE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2"
                >
                  <CreditCard className="h-4 w-4" /> Adhérer et payer en ligne (CB)
                </a>
              </Button>
              <p className="text-xs text-muted-foreground">
                Paiement en ligne sécurisé (3D Secure), gratuit pour
                l’adhérent. Paiement en 3 fois possible, à 3 mois d’intervalle
                (septembre, décembre, mars). Inscriptions en ligne à partir du
                1er septembre — ou rendez-vous au Forum de l’Union, samedi
                5 septembre 2026, salle de la Ferme à Longvilliers, 10h-16h30.
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Autres moyens de paiement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    <strong className="text-foreground">Par chèque</strong> à
                    l’ordre de l’UNION, avec le bulletin d’adhésion : par
                    courrier (Union, Mairie de Rochefort, Place des Halles,
                    78730 Rochefort-en-Yvelines) ou remis à votre animateur lors
                    de la première séance. Paiement en 3 fois possible au-delà
                    de 100 €.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    <strong className="text-foreground">PASS+ Yvelines</strong>{" "}
                    : jusqu’à 80 € pour les écoliers et étudiants — l’Union est
                    affiliée au dispositif du département (
                    <a
                      href="https://www.passplus.fr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      passplus.fr
                    </a>
                    ).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    <strong className="text-foreground">Chèques ANCV</strong>{" "}
                    (Sport ou Vacances) acceptés.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Les espèces ne sont acceptées que le jour du Forum.
                  </span>
                </li>
              </ul>
              <Separator />
              <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <Heart className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  Vous souhaitez soutenir l’Union par un{" "}
                  <strong className="text-foreground">don</strong> ?
                  Contactez-nous :{" "}
                  <a
                    href="mailto:secretariat@union-rochefort-longvilliers.com"
                    className="text-primary hover:underline"
                  >
                    secretariat@union-rochefort-longvilliers.com
                  </a>
                </span>
              </p>
            </CardContent>
          </Card>
        </div>
      </Container>
    </section>
  )
}
