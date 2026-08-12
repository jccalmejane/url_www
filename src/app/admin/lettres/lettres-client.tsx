"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Newsletter } from "@/content/newsletters"

const MOIS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
]

export function AdminLettres({ initiales }: { initiales: Newsletter[] }) {
  const router = useRouter()
  const [message, setMessage] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)

  async function ajouter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnCours(true)
    setMessage("")
    const res = await fetch("/api/admin/lettres", {
      method: "POST",
      body: new FormData(e.currentTarget),
    })
    setEnCours(false)
    const data = await res.json()
    if (res.ok) {
      setMessage("✅ Lettre publiée — elle s'affiche en tête de la page Lettres d'information.")
      ;(e.target as HTMLFormElement).reset()
      router.refresh()
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function supprimer(lettre: Newsletter) {
    if (!window.confirm(`Retirer la lettre « ${lettre.date} » du site ?`)) return
    const res = await fetch("/api/admin/lettres", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: lettre.slug }),
    })
    if (res.ok) {
      setMessage(`✅ Lettre « ${lettre.date} » retirée.`)
      router.refresh()
    } else {
      const data = await res.json()
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  const anneeCourante = new Date().getFullYear()

  return (
    <div className="min-h-svh bg-muted/30 p-4 md:p-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Administration
        </Link>
        <h1 className="mb-6 text-2xl font-bold">Lettres d’information</h1>

        <Card className="mb-8 rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5 text-primary" /> Publier une nouvelle lettre
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={ajouter} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Mois de la lettre
                <select
                  name="mois"
                  required
                  className="mt-1 block w-full rounded-lg border border-border bg-white px-3 py-2"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Choisir le mois…
                  </option>
                  {MOIS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Année
                <Input
                  name="annee"
                  type="number"
                  defaultValue={anneeCourante}
                  min={2000}
                  max={2100}
                  className="mt-1"
                  required
                />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Fichier PDF de la lettre (recommandé)
                <Input name="pdf" type="file" accept=".pdf" className="mt-1" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Vignette (une photo de la lettre, facultatif)
                <Input name="vignette" type="file" accept="image/*" className="mt-1" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Lien « version web » chez le prestataire d’emailing (facultatif)
                <Input name="url" type="url" placeholder="https://…" className="mt-1" />
              </label>
              <Button type="submit" className="rounded-2xl sm:col-span-2" disabled={enCours}>
                {enCours ? "Publication…" : "Publier la lettre"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {message && <p className="mb-4 text-sm font-medium">{message}</p>}

        <h2 className="mb-3 text-lg font-semibold">Lettres en ligne ({initiales.length})</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          La première de la liste est affichée en entier sur la page publique.
        </p>
        <div className="space-y-3">
          {initiales.map((l) => (
            <Card key={l.slug} className="rounded-2xl">
              <CardContent className="flex items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-3">
                  {l.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={l.image}
                      alt=""
                      className="h-12 w-20 rounded-lg border border-border object-cover"
                    />
                  ) : (
                    <div className="h-12 w-20 rounded-lg border border-dashed border-border" />
                  )}
                  <div>
                    <div className="font-semibold">{l.date}</div>
                    <div className="text-xs text-muted-foreground">
                      {l.pdf ? "PDF ✓" : "PDF —"} · {l.url ? "Version web ✓" : "Version web —"}
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 rounded-xl text-destructive hover:bg-destructive/10"
                  onClick={() => supprimer(l)}
                >
                  <Trash2 className="mr-1 h-4 w-4" /> Retirer
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
