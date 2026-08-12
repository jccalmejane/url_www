"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { UnionEvent } from "@/content/events"

export function AdminActualites({
  initiales,
  activites,
}: {
  initiales: UnionEvent[]
  activites: { slug: string; name: string }[]
}) {
  const nomActivite = (slug?: string) =>
    activites.find((a) => a.slug === slug)?.name
  const router = useRouter()
  const [message, setMessage] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)

  async function ajouter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnCours(true)
    setMessage("")
    const res = await fetch("/api/admin/actualites", {
      method: "POST",
      body: new FormData(e.currentTarget),
    })
    setEnCours(false)
    const data = await res.json()
    if (res.ok) {
      setMessage("✅ Actualité ajoutée — elle est en ligne.")
      ;(e.target as HTMLFormElement).reset()
      router.refresh()
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function supprimer(index: number, titre: string) {
    if (!window.confirm(`Supprimer « ${titre} » ? Cette action est immédiate.`)) return
    const res = await fetch("/api/admin/actualites", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ index }),
    })
    if (res.ok) {
      setMessage(`✅ « ${titre} » supprimée.`)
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
        <h1 className="mb-6 text-2xl font-bold">Actualités</h1>

        <Card className="mb-8 rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5 text-primary" /> Ajouter une actualité
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={ajouter} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input name="date" placeholder="Date affichée (ex. 21 NOV)" required />
              <Input name="title" placeholder="Titre (ex. Assemblée Générale)" required />
              <Input
                name="place"
                placeholder="Lieu (ex. Salle de la Ferme – Longvilliers)"
                className="sm:col-span-2"
              />
              <Textarea
                name="desc"
                placeholder="Description courte (une ou deux phrases)"
                className="sm:col-span-2"
              />
              <label className="text-sm font-medium sm:col-span-2">
                Photo (facultatif)
                <Input name="photo" type="file" accept="image/*" className="mt-1" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Activité concernée (facultatif — l’actualité apparaîtra aussi sur
                la page de cette activité)
                <select
                  name="activite"
                  defaultValue=""
                  className="mt-1 block w-full rounded-lg border border-border bg-white px-3 py-2"
                >
                  <option value="">Aucune — actualité générale</option>
                  {activites.map((a) => (
                    <option key={a.slug} value={a.slug}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit" className="rounded-2xl sm:col-span-2" disabled={enCours}>
                {enCours ? "Ajout…" : "Ajouter l'actualité"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {message && <p className="mb-4 text-sm font-medium">{message}</p>}

        <h2 className="mb-3 text-lg font-semibold">
          Actualités en ligne ({initiales.length})
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Les trois premières alimentent le bandeau défilant de l’accueil.
        </p>
        <div className="space-y-3">
          {initiales.map((ev, i) => (
            <Card key={`${ev.date}-${ev.title}`} className="rounded-2xl">
              <CardContent className="flex items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-3">
                  {ev.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={ev.image}
                      alt=""
                      className="h-12 w-20 shrink-0 rounded-lg border border-border object-cover"
                    />
                  )}
                  <div>
                  <div className="font-semibold">
                    <span className="mr-2 rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                      {ev.date}
                    </span>
                    {ev.title}
                  </div>
                  {(ev.desc || ev.place) && (
                    <div className="mt-1 text-sm text-muted-foreground">
                      {ev.desc} {ev.place && `— ${ev.place}`}
                    </div>
                  )}
                  {ev.activite && (
                    <div className="mt-1 text-xs font-medium text-primary">
                      Activité : {nomActivite(ev.activite) ?? ev.activite}
                    </div>
                  )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 rounded-xl text-destructive hover:bg-destructive/10"
                  onClick={() => supprimer(i, ev.title)}
                >
                  <Trash2 className="mr-1 h-4 w-4" /> Supprimer
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
