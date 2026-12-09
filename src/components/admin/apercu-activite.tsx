"use client"

/**
 * Aperçu d'une activité avant publication.
 *
 * Reproduit les deux endroits où une activité se voit sur le site public :
 * la vignette de l'accueil (`src/components/activities.tsx`) et le haut de sa
 * page (`src/app/activites/[slug]/page.tsx`). Rien n'est enregistré ni envoyé :
 * tout est calculé dans le navigateur à partir du formulaire.
 *
 * ⚠️ Si l'un de ces deux rendus publics change, celui-ci doit suivre, sinon
 * l'aperçu ment — et un aperçu qui ment est pire que pas d'aperçu du tout.
 */
import { Globe, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export type ApercuActivite = {
  name: string
  categorie: string
  description: string
  img?: string
  whatsapp?: string
  website?: string
  practical: {
    public?: string
    animateur?: string
    contact?: string
    lieu?: string
    cotisation?: string
    horaires?: string
    note?: string
  }
}

// Mêmes libellés et même ordre que la page publique.
const LIGNES: [string, keyof ApercuActivite["practical"]][] = [
  ["Public", "public"],
  ["Animation", "animateur"],
  ["Contact", "contact"],
  ["Lieu", "lieu"],
  ["Cotisation annuelle", "cotisation"],
  ["Horaires", "horaires"],
  ["À noter", "note"],
]

export function ApercuActiviteVue({ a }: { a: ApercuActivite }) {
  const lignes = LIGNES.map(([label, champ]) => [label, a.practical[champ]] as const).filter(
    (l): l is readonly [string, string] => Boolean(l[1]?.trim())
  )
  const fond = a.img
    ? { backgroundImage: `url(${a.img})` }
    : { backgroundImage: "linear-gradient(135deg,#e9e9ef,#dcdced)" }

  return (
    <div className="space-y-6">
      {/* ─── 1. La vignette, telle qu'elle apparaîtra sur l'accueil ─── */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Sur l’accueil, dans « {a.categorie || "— catégorie non choisie —"} »
        </p>
        <div className="max-w-56">
          <div
            className="group relative overflow-hidden rounded-xl border border-border"
            style={{ height: "9.5rem" }}
          >
            <div
              className="absolute inset-0 bg-center bg-cover opacity-80"
              style={fond}
              aria-hidden="true"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3">
              <h3 className="text-base font-semibold text-white drop-shadow md:text-lg">
                {a.name || "Nom de l’activité"}
              </h3>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 2. Le haut de sa page ─── */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Sa page
        </p>
        <div className="rounded-2xl border border-border bg-white p-5">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary">
                Activité
              </p>
              <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
                {a.name || "Nom de l’activité"}
              </h1>
              <p className="mt-4 whitespace-pre-line text-muted-foreground">
                {a.description || "Le descriptif apparaîtra ici."}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {a.website && (
                  <Button variant="outline" className="rounded-2xl" type="button" disabled>
                    <Globe className="mr-2 h-4 w-4" /> Site de la section
                  </Button>
                )}
                {a.whatsapp ? (
                  <Button
                    className="rounded-2xl bg-[#25D366] text-white hover:bg-[#25D366]"
                    type="button"
                    disabled
                  >
                    <MessageCircle className="mr-2 h-4 w-4" /> Rejoindre le groupe WhatsApp
                  </Button>
                ) : (
                  <p className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-2 text-sm text-muted-foreground">
                    <MessageCircle className="h-4 w-4" /> Groupe WhatsApp : lien à venir
                  </p>
                )}
              </div>
            </div>
            {a.img && (
              <div className="overflow-hidden rounded-2xl border border-border shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.img} alt="" className="h-48 w-full object-cover md:h-56" />
              </div>
            )}
          </div>

          {lignes.length > 0 && (
            <Card className="mt-8 rounded-2xl">
              <CardHeader>
                <CardTitle>Infos pratiques</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-sm md:grid-cols-2">
                  {lignes.map(([label, valeur]) => (
                    <div key={label}>
                      <dt className="font-semibold text-primary">{label}</dt>
                      <dd className="mt-1 whitespace-pre-line text-muted-foreground">
                        {valeur}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        L’agenda de l’activité et les comptes rendus de sorties s’ajouteront sous
        ce bloc une fois l’activité créée.
      </p>
    </div>
  )
}

/** Lit le formulaire et en fait un aperçu. `photo` : l'image choisie, si elle l'est. */
export function apercuDepuisFormulaire(
  form: HTMLFormElement,
  imageChoisie?: string
): ApercuActivite {
  const d = new FormData(form)
  const texte = (nom: string) => String(d.get(nom) ?? "").trim() || undefined
  return {
    name: texte("name") ?? "",
    categorie: texte("categorie") ?? "",
    description: texte("description") ?? "",
    img: imageChoisie,
    whatsapp: texte("whatsapp"),
    website: texte("website"),
    practical: {
      public: texte("practical_public"),
      animateur: texte("practical_animateur"),
      contact: texte("practical_contact"),
      lieu: texte("practical_lieu"),
      cotisation: texte("practical_cotisation"),
      horaires: texte("practical_horaires"),
      note: texte("practical_note"),
    },
  }
}
