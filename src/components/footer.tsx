import Link from "next/link"
import { Heart, ArrowRight, LogIn, Mail, MapPin } from "lucide-react"
import { Container } from "@/components/primitives"
import { ASSOCONNECT_CONNEXION } from "@/lib/assoconnect"

const planDuSite = [
  { label: "Accueil", href: "/#top" },
  { label: "L’Union", href: "/#union" },
  { label: "Activités", href: "/#activites" },
  { label: "Actualités", href: "/#events" },
  { label: "Galerie photos", href: "/#galerie" },
  { label: "Adhésion & dons", href: "/#adhesion" },
  { label: "Contact", href: "/#contact" },
]

const vieAssociative = [
  { label: "Vie de l’asso", href: "/vie-de-lasso" },
  { label: "Lettres d’information", href: "/lettres-dinformation" },
  { label: "Statuts de l’Union", href: "/vie-de-lasso/statuts" },
  { label: "Règlement intérieur", href: "/vie-de-lasso/reglement-interieur" },
  { label: "Mentions légales", href: "/mentions-legales" },
]

export default function Footer() {
  return (
    <footer className="border-t border-border py-10 text-sm">
      <Container>
        {/* Plan du site */}
        <div className="mb-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
          <div>
            <h3 className="mb-3 font-semibold uppercase tracking-wider text-primary">
              Plan du site
            </h3>
            <ul className="space-y-2">
              {planDuSite.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-muted-foreground hover:text-primary hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-3 font-semibold uppercase tracking-wider text-primary">
              Vie associative
            </h3>
            <ul className="space-y-2">
              {vieAssociative.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-muted-foreground hover:text-primary hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-3 font-semibold uppercase tracking-wider text-primary">
              Contact
            </h3>
            <ul className="space-y-2 text-muted-foreground">
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <a
                  href="mailto:secretariat@union-rochefort-longvilliers.com"
                  className="hover:text-primary hover:underline"
                >
                  secretariat@union-rochefort-longvilliers.com
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  Union — Mairie de Rochefort, Place des Halles,
                  <br />
                  78730 Rochefort-en-Yvelines
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-6 md:flex-row">
          <p className="text-muted-foreground">
            © {new Date().getFullYear()} Union de Rochefort et Longvilliers.
            Tous droits réservés ·{" "}
            <Link href="/mentions-legales" className="hover:underline">
              Mentions légales
            </Link>{" "}
            ·{" "}
            <Link href="/admin" className="hover:underline">
              Administration
            </Link>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* Espace adhérent AssoConnect : l'adhésion, les paiements et le
                compte de l'adhérent y restent (§ 13 du journal des décisions). */}
            <a
              href={ASSOCONNECT_CONNEXION}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 hover:bg-muted"
            >
              <LogIn className="h-4 w-4 text-primary" /> Se connecter à
              AssoConnect
            </a>
            <Link
              href="/#adhesion"
              className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 hover:bg-muted"
            >
              <Heart className="h-4 w-4 text-primary" /> Adhérer / Donner
            </Link>
            <Link
              href="/#top"
              className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 hover:bg-muted"
            >
              Haut de page <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  )
}
