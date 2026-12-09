"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CirclePause, Eye, EyeOff, Pencil, CirclePlay, Plus, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ApercuActiviteVue,
  apercuDepuisFormulaire,
  type ApercuActivite,
} from "@/components/admin/apercu-activite"
import type { ActivityInfo } from "@/content/activities"

const CATEGORIES = [
  "Activités culturelles",
  "Activités artistiques et manuelles",
  "Activités ludiques",
  "Activités sportives et de bien-être",
  "Activités musicales",
]

const INFOS_PRATIQUES: { champ: keyof NonNullable<ActivityInfo["practical"]>; label: string }[] = [
  { champ: "public", label: "Public (ex. Enfants, ados, adultes)" },
  { champ: "animateur", label: "Animateur / animatrice (nom, téléphone, email)" },
  { champ: "contact", label: "Contact (si différent de l'animateur)" },
  { champ: "lieu", label: "Lieu (ex. Salle de la Ferme)" },
  { champ: "cotisation", label: "Cotisation annuelle (ex. 150 €)" },
  { champ: "horaires", label: "Horaires (ex. Mardi 14h-17h)" },
  { champ: "note", label: "À noter (facultatif)" },
]

export function AdminActivites({
  initiales,
  peutSupprimer,
}: {
  initiales: ActivityInfo[]
  peutSupprimer: boolean
}) {
  const router = useRouter()
  const [message, setMessage] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)
  const [enEdition, setEnEdition] = React.useState<ActivityInfo | null>(null)
  const formRef = React.useRef<HTMLDivElement>(null)

  // ─── Aperçu avant publication ───
  // Les champs restent non contrôlés (defaultValue) : on relit le formulaire
  // à chaque frappe plutôt que de tout passer en état React, ce qui aurait
  // demandé de réécrire chaque champ.
  const [apercu, setApercu] = React.useState<ApercuActivite | null>(null)
  // L'adresse temporaire de la photo choisie, à libérer quand elle change.
  const urlPhoto = React.useRef<string | null>(null)

  function libererPhoto() {
    if (urlPhoto.current) {
      URL.revokeObjectURL(urlPhoto.current)
      urlPhoto.current = null
    }
  }
  React.useEffect(() => libererPhoto, [])

  /** Relit le formulaire. `forcer` sert au premier clic, aperçu encore fermé. */
  function rafraichirApercu(form: HTMLFormElement, forcer = false) {
    if (!forcer && !apercu) return
    const fichier = (form.elements.namedItem("photo") as HTMLInputElement | null)?.files?.[0]
    libererPhoto()
    if (fichier) urlPhoto.current = URL.createObjectURL(fichier)
    setApercu(apercuDepuisFormulaire(form, urlPhoto.current ?? enEdition?.img))
  }

  function fermerApercu() {
    libererPhoto()
    setApercu(null)
  }

  function commencerEdition(a: ActivityInfo) {
    setEnEdition(a)
    setMessage("")
    fermerApercu()
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnCours(true)
    setMessage("")
    const form = new FormData(e.currentTarget)
    if (enEdition) form.set("slug", enEdition.slug)
    const res = await fetch("/api/admin/activites", {
      method: enEdition ? "PUT" : "POST",
      body: form,
    })
    setEnCours(false)
    const data = await res.json()
    if (res.ok) {
      setMessage(
        enEdition
          ? `✅ « ${form.get("name")} » mise à jour — les changements sont en ligne.`
          : "✅ Activité créée — sa page et sa vignette sont en ligne."
      )
      setEnEdition(null)
      fermerApercu()
      ;(e.target as HTMLFormElement).reset()
      router.refresh()
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function basculerSuspension(a: ActivityInfo) {
    const suspendre = !a.suspendue
    const res = await fetch("/api/admin/activites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: a.slug, suspendue: suspendre }),
    })
    if (res.ok) {
      setMessage(
        suspendre
          ? `✅ « ${a.name} » suspendue : elle n'apparaît plus sur le site (sa page reste accessible avec un bandeau).`
          : `✅ « ${a.name} » réactivée.`
      )
      router.refresh()
    } else {
      const data = await res.json().catch(() => ({}))
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function supprimer(a: ActivityInfo) {
    if (
      !window.confirm(
        `Supprimer l'activité « ${a.name} » ?\nSa page et sa vignette disparaîtront du site immédiatement.`
      )
    )
      return
    const res = await fetch("/api/admin/activites", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: a.slug }),
    })
    if (res.ok) {
      setMessage(`✅ « ${a.name} » supprimée.`)
      if (enEdition?.slug === a.slug) setEnEdition(null)
      router.refresh()
    } else {
      const data = await res.json()
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  return (
    <div className="min-h-svh bg-muted/30 p-4 md:p-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Administration
        </Link>
        <h1 className="mb-6 text-2xl font-bold">Activités</h1>

        <div ref={formRef}>
          <Card className="mb-8 rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-lg">
                <span className="flex items-center gap-2">
                  {enEdition ? (
                    <>
                      <Pencil className="h-5 w-5 text-primary" /> Modifier «{" "}
                      {enEdition.name} »
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5 text-primary" /> Ajouter une activité
                    </>
                  )}
                </span>
                {enEdition && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl"
                    onClick={() => setEnEdition(null)}
                  >
                    <X className="mr-1 h-4 w-4" /> Annuler
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* key force le formulaire à se re-remplir quand on change de mode */}
              <form
                key={enEdition?.slug ?? "nouvelle"}
                onSubmit={envoyer}
                onInput={(e) => rafraichirApercu(e.currentTarget)}
                onChange={(e) => rafraichirApercu(e.currentTarget)}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <Input
                  name="name"
                  placeholder="Nom de l'activité"
                  defaultValue={enEdition?.name}
                  required
                />
                <label className="text-sm font-medium">
                  <select
                    name="categorie"
                    required
                    defaultValue={enEdition?.categorie ?? ""}
                    className="block w-full rounded-lg border border-border bg-white px-3 py-2"
                  >
                    <option value="" disabled>
                      Choisir la catégorie…
                    </option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <Textarea
                  name="description"
                  placeholder="Descriptif de l'activité (le texte de présentation de sa page)"
                  className="sm:col-span-2"
                  rows={5}
                  defaultValue={enEdition?.description}
                  required
                />
                <label className="text-sm font-medium sm:col-span-2">
                  Photo de l’activité (bannière{enEdition ? " — laisser vide pour garder l’actuelle" : ", facultatif"})
                  {enEdition?.img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={enEdition.img}
                      alt=""
                      className="my-2 h-16 w-auto rounded-lg border border-border"
                    />
                  )}
                  <Input name="photo" type="file" accept="image/*" className="mt-1" />
                </label>

                <details
                  className="sm:col-span-2 rounded-xl border border-border p-3"
                  open={enEdition ? true : undefined}
                >
                  <summary className="cursor-pointer text-sm font-semibold">
                    Infos pratiques (facultatif)
                  </summary>
                  <div className="mt-3 grid grid-cols-1 gap-3">
                    {INFOS_PRATIQUES.map((i) => (
                      <Input
                        key={i.champ}
                        name={`practical_${i.champ}`}
                        placeholder={i.label}
                        defaultValue={enEdition?.practical?.[i.champ]}
                      />
                    ))}
                  </div>
                </details>

                <Input
                  name="whatsapp"
                  type="url"
                  placeholder="Lien groupe WhatsApp (facultatif)"
                  defaultValue={enEdition?.whatsapp}
                />
                <Input
                  name="website"
                  type="url"
                  placeholder="Site de la section (facultatif)"
                  defaultValue={enEdition?.website}
                />

                {/* Aperçu : rien n'est enregistré tant qu'on n'a pas publié. */}
                <div className="sm:col-span-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full rounded-2xl"
                    onClick={(e) => {
                      const form = e.currentTarget.form
                      if (!form) return
                      if (apercu) fermerApercu()
                      else rafraichirApercu(form, true)
                    }}
                  >
                    {apercu ? (
                      <>
                        <EyeOff className="mr-2 h-4 w-4" /> Masquer l’aperçu
                      </>
                    ) : (
                      <>
                        <Eye className="mr-2 h-4 w-4" /> Voir l’aperçu avant de publier
                      </>
                    )}
                  </Button>

                  {apercu && (
                    <div className="mt-4 rounded-2xl border-2 border-dashed border-primary/40 bg-muted/30 p-4">
                      <p className="mb-4 text-sm font-semibold text-primary">
                        Aperçu — rien n’est encore en ligne
                      </p>
                      <ApercuActiviteVue a={apercu} />
                    </div>
                  )}
                </div>

                <Button type="submit" className="rounded-2xl sm:col-span-2" disabled={enCours}>
                  {enCours
                    ? "Enregistrement…"
                    : enEdition
                      ? "Enregistrer les modifications"
                      : "Créer l'activité"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {message && <p className="mb-4 text-sm font-medium">{message}</p>}

        {CATEGORIES.map((cat) => {
          const dansCat = initiales.filter((a) => a.categorie === cat)
          if (dansCat.length === 0) return null
          return (
            <div key={cat} className="mb-6">
              <h2 className="mb-3 text-lg font-semibold">{cat}</h2>
              <div className="space-y-2">
                {dansCat.map((a) => (
                  <Card key={a.slug} className={`rounded-2xl ${a.suspendue ? "opacity-70" : ""}`}>
                    <CardContent className="flex items-center justify-between gap-4 py-3">
                      <div className="flex items-center gap-3">
                        {a.img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={a.img}
                            alt=""
                            className="h-10 w-16 rounded-lg border border-border object-cover"
                          />
                        ) : (
                          <div className="h-10 w-16 rounded-lg border border-dashed border-border" />
                        )}
                        <div className="font-medium">
                          {a.name}
                          {a.suspendue && (
                            <span className="ml-2 rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                              suspendue
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          onClick={() => basculerSuspension(a)}
                          title={
                            a.suspendue
                              ? "Réafficher l'activité sur le site"
                              : "Masquer l'activité du site sans la supprimer"
                          }
                        >
                          {a.suspendue ? (
                            <CirclePlay className="mr-1 h-4 w-4" />
                          ) : (
                            <CirclePause className="mr-1 h-4 w-4" />
                          )}
                          {a.suspendue ? "Réactiver" : "Suspendre"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          onClick={() => commencerEdition(a)}
                        >
                          <Pencil className="mr-1 h-4 w-4" /> Modifier
                        </Button>
                        {peutSupprimer && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-xl text-destructive hover:bg-destructive/10"
                            onClick={() => supprimer(a)}
                          >
                            <Trash2 className="mr-1 h-4 w-4" /> Supprimer
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
