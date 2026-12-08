"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  ExternalLink,
  FileText,
  LogOut,
  Plus,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ActivityInfo } from "@/content/activities"

const MOIS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
]

export function EspaceResponsable({
  activite,
  choix,
  admin,
  recits,
}: {
  activite: ActivityInfo
  choix: { slug: string; name: string }[]
  admin: boolean
  recits: { slug: string; titre: string; date: string; publiee: boolean }[]
}) {
  const router = useRouter()
  const [message, setMessage] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)
  const maintenant = new Date()
  const moisCourant = `${MOIS[maintenant.getMonth()]} ${maintenant.getFullYear()}`

  async function publier(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnCours(true)
    setMessage("")
    const form = new FormData(e.currentTarget)
    form.set("activite", activite.slug)
    const res = await fetch("/api/responsable/journal", {
      method: "POST",
      body: form,
    })
    setEnCours(false)
    const data = await res.json()
    if (res.ok) {
      setMessage("✅ Publication en ligne sur votre page.")
      ;(e.target as HTMLFormElement).reset()
      router.refresh()
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function supprimerPublication(index: number, titre: string) {
    if (!window.confirm(`Supprimer la publication « ${titre} » ?`)) return
    const res = await fetch("/api/responsable/journal", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activite: activite.slug, index }),
    })
    const data = await res.json()
    setMessage(res.ok ? `✅ « ${titre} » supprimée.` : `❌ ${data.erreur}`)
    if (res.ok) router.refresh()
  }

  async function ajouterEvenement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnCours(true)
    setMessage("")
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/responsable/evenements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        activite: activite.slug,
        date: form.get("date"),
        title: form.get("title"),
        desc: form.get("desc"),
        place: form.get("place"),
      }),
    })
    setEnCours(false)
    const data = await res.json()
    if (res.ok) {
      setMessage("✅ Événement ajouté à votre page.")
      ;(e.target as HTMLFormElement).reset()
      router.refresh()
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function supprimerEvenement(index: number, titre: string) {
    if (!window.confirm(`Supprimer l'événement « ${titre} » ?`)) return
    const res = await fetch("/api/responsable/evenements", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activite: activite.slug, index }),
    })
    const data = await res.json()
    setMessage(res.ok ? `✅ « ${titre} » supprimé.` : `❌ ${data.erreur}`)
    if (res.ok) router.refresh()
  }

  return (
    <div className="min-h-svh bg-muted/30 p-4 md:p-8">
      <div className="mx-auto max-w-3xl">
        {admin && (
          <Link
            href="/admin"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Administration
          </Link>
        )}
        {choix.length > 1 && (
          <label className="mb-4 block text-sm font-medium">
            Activité
            <select
              value={activite.slug}
              onChange={(e) => {
                setMessage("")
                router.push(`/responsable?activite=${encodeURIComponent(e.target.value)}`)
              }}
              className="mt-1 block w-full rounded-lg border border-border bg-white px-3 py-2 sm:w-80"
            >
              {choix.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">
            <span className="text-primary">{activite.name}</span> — espace
            responsable
          </h1>
          <div className="flex items-center gap-2">
            <Link
              href={`/activites/${activite.slug}`}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-muted"
            >
              <ExternalLink className="h-4 w-4" /> Voir la page
            </Link>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={async () => {
                await fetch("/api/admin/logout", { method: "POST" })
                router.push("/admin/connexion")
                router.refresh()
              }}
            >
              <LogOut className="mr-1 h-4 w-4" /> Se déconnecter
            </Button>
          </div>
        </div>

        {message && <p className="mb-4 text-sm font-medium">{message}</p>}

        {/* Comptes rendus : l'éditeur par blocs, le même que celui des
            lettres d'information. C'est ici que se fabrique un document
            illustré — titre, texte, photos commentées, galerie. */}
        <Card className="mb-6 rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-primary" /> Comptes rendus de sorties
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Un document illustré, comme une lettre d’information : titre, texte,
              photos et légendes. Il s’affiche sur la page de votre activité.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="rounded-2xl">
                <Link
                  href={`/admin/publications?modele=compte-rendu&activite=${encodeURIComponent(activite.slug)}`}
                >
                  <Plus className="mr-1 h-4 w-4" /> Nouveau compte rendu
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-2xl">
                <Link
                  href={`/admin/publications?nouveau=1&activite=${encodeURIComponent(activite.slug)}`}
                >
                  Partir d’une page vierge
                </Link>
              </Button>
            </div>
            {recits.length > 0 && (
              <ul className="divide-y divide-border rounded-xl border border-border bg-white">
                {recits.map((r) => (
                  <li key={r.slug} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{r.titre}</span>
                      <span className="text-xs text-muted-foreground">
                        {r.date || "sans date"} ·{" "}
                        {r.publiee ? "en ligne" : "brouillon, pas encore visible"}
                      </span>
                    </span>
                    <Link
                      href={`/admin/publications?slug=${encodeURIComponent(r.slug)}`}
                      className="shrink-0 text-sm font-medium text-primary hover:underline"
                    >
                      Modifier
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Publications (Photos & actualités) */}
        <Card className="mb-6 rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Camera className="h-5 w-5 text-primary" /> Publier photos &
              actualités
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={publier} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input name="title" placeholder="Titre (ex. Sortie au Louvre)" required />
              <Input name="date" defaultValue={moisCourant} required />
              <Textarea
                name="text"
                placeholder="Quelques lignes de récit (facultatif)"
                className="sm:col-span-2"
                rows={4}
              />
              <label className="text-sm font-medium sm:col-span-2">
                Photos (jusqu’à 4)
                <Input name="photos" type="file" accept="image/*" multiple className="mt-1" />
              </label>
              <Button type="submit" className="rounded-2xl sm:col-span-2" disabled={enCours}>
                {enCours ? "Publication…" : "Publier"}
              </Button>
            </form>

            <div className="mt-6 space-y-2">
              {activite.journal.map((j, i) => (
                <div
                  key={`${j.date}-${j.title}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-3"
                >
                  <div className="flex items-center gap-3">
                    {j.photos?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={j.photos[0]}
                        alt=""
                        className="h-10 w-16 shrink-0 rounded-lg border border-border object-cover"
                      />
                    ) : (
                      <div className="h-10 w-16 shrink-0 rounded-lg border border-dashed border-border" />
                    )}
                    <div>
                      <div className="text-sm font-medium">{j.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {j.date}
                        {j.photos?.length ? ` · ${j.photos.length} photo(s)` : ""}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 rounded-xl text-destructive hover:bg-destructive/10"
                    onClick={() => supprimerPublication(i, j.title)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {activite.journal.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Aucune publication pour l’instant. (Les articles issus des
                  lettres d’information s’affichent aussi sur votre page, mais
                  se gèrent séparément.)
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Événements de l'activité */}
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-5 w-5 text-primary" /> Événements de
              l’activité
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={ajouterEvenement} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input name="date" placeholder="Date affichée (ex. JEU 15 OCT 2026)" required />
              <Input name="title" placeholder="Titre (ex. Journée à Chartres)" required />
              <Input name="place" placeholder="Lieu (facultatif)" className="sm:col-span-2" />
              <Textarea
                name="desc"
                placeholder="Description courte (facultatif)"
                className="sm:col-span-2"
              />
              <Button
                type="submit"
                variant="outline"
                className="rounded-2xl sm:col-span-2"
                disabled={enCours}
              >
                <Plus className="mr-1 h-4 w-4" /> Ajouter l’événement
              </Button>
            </form>

            <div className="mt-6 space-y-2">
              {activite.events.map((ev, i) => (
                <div
                  key={`${ev.date}-${ev.title}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-3"
                >
                  <div className="text-sm">
                    <span className="mr-2 rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                      {ev.date}
                    </span>
                    <span className="font-medium">{ev.title}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 rounded-xl text-destructive hover:bg-destructive/10"
                    onClick={() => supprimerEvenement(i, ev.title)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
