"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  Heading,
  Image as ImageIcon,
  Images,
  Minus,
  MousePointerClick,
  Move,
  Pencil,
  Plus,
  Save,
  Trash2,
  Type,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { BlocRendu } from "@/components/publication-render"
import type { Bloc, Publication } from "@/content/publications"

const PALETTE: { type: Bloc["type"]; label: string; icone: React.ElementType; neuf: () => Bloc }[] = [
  { type: "titre", label: "Titre", icone: Heading, neuf: () => ({ type: "titre", texte: "Nouveau titre" }) },
  { type: "texte", label: "Texte", icone: Type, neuf: () => ({ type: "texte", texte: "Votre texte…" }) },
  { type: "image", label: "Image", icone: ImageIcon, neuf: () => ({ type: "image", src: "", legende: "" }) },
  {
    type: "galerie",
    label: "Galerie",
    icone: Images,
    neuf: () => ({ type: "galerie", photos: [], colonnes: 3, legende: "" }),
  },
  {
    type: "bouton",
    label: "Bouton",
    icone: MousePointerClick,
    neuf: () => ({ type: "bouton", texte: "En savoir plus", lien: "/" }),
  },
  { type: "separateur", label: "Séparateur", icone: Minus, neuf: () => ({ type: "separateur" }) },
  { type: "espaceur", label: "Espaceur", icone: Move, neuf: () => ({ type: "espaceur" }) },
]

export function EditeurPublication({
  publications,
  initiale,
}: {
  publications: Publication[]
  initiale?: Publication
}) {
  const router = useRouter()
  const [titre, setTitre] = React.useState(initiale?.titre ?? "")
  const [date, setDate] = React.useState(initiale?.date ?? "")
  const [publiee, setPubliee] = React.useState(initiale?.publiee ?? false)
  const [blocs, setBlocs] = React.useState<Bloc[]>(initiale?.blocs ?? [])
  const [selection, setSelection] = React.useState<number | null>(null)
  const [apercu, setApercu] = React.useState(false)
  const [message, setMessage] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)

  function maj(i: number, modif: Partial<Bloc>) {
    setBlocs((b) => b.map((x, j) => (j === i ? ({ ...x, ...modif } as Bloc) : x)))
  }
  function ajouter(neuf: Bloc) {
    setBlocs((b) => [...b, neuf])
    setSelection(blocs.length)
  }
  function deplacer(i: number, sens: -1 | 1) {
    const j = i + sens
    if (j < 0 || j >= blocs.length) return
    setBlocs((b) => {
      const c = [...b]
      ;[c[i], c[j]] = [c[j], c[i]]
      return c
    })
    setSelection(j)
  }
  function supprimer(i: number) {
    setBlocs((b) => b.filter((_, j) => j !== i))
    setSelection(null)
  }

  async function envoyerImage(fichier: File): Promise<string | null> {
    const fd = new FormData()
    fd.set("photo", fichier)
    const res = await fetch("/api/admin/publications/image", { method: "POST", body: fd })
    const data = await res.json()
    if (res.ok) return data.url as string
    setMessage(`❌ ${data.erreur ?? "Téléversement impossible"}`)
    return null
  }

  async function televerser(i: number, fichier: File) {
    const url = await envoyerImage(fichier)
    if (url) maj(i, { src: url } as Partial<Bloc>)
  }

  // Galerie : plusieurs photos d'un coup, ajoutées à la suite des existantes
  async function televerserGalerie(i: number, fichiers: FileList) {
    setMessage(`⏳ Envoi de ${fichiers.length} photo(s)…`)
    const urls: string[] = []
    for (const f of Array.from(fichiers)) {
      const url = await envoyerImage(f)
      if (url) urls.push(url)
    }
    if (urls.length) {
      setBlocs((b) =>
        b.map((x, j) =>
          j === i && x.type === "galerie" ? { ...x, photos: [...x.photos, ...urls] } : x
        )
      )
      setMessage(`✅ ${urls.length} photo(s) ajoutée(s) à la galerie.`)
    }
  }

  function retirerPhoto(i: number, photo: string) {
    setBlocs((b) =>
      b.map((x, j) =>
        j === i && x.type === "galerie"
          ? { ...x, photos: x.photos.filter((p) => p !== photo) }
          : x
      )
    )
  }

  async function enregistrer() {
    if (!titre.trim()) {
      setMessage("❌ Donnez un titre à votre publication.")
      return
    }
    setEnCours(true)
    setMessage("")
    const res = await fetch("/api/admin/publications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: initiale?.slug, titre, date, publiee, blocs }),
    })
    setEnCours(false)
    const data = await res.json()
    if (res.ok) {
      setMessage(
        publiee
          ? "✅ Publication enregistrée et en ligne."
          : "✅ Brouillon enregistré (pas encore visible du public)."
      )
      router.refresh()
      if (!initiale) router.push(`/admin/publications?slug=${data.slug}`)
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function supprimerPublication(p: Publication) {
    if (!window.confirm(`Supprimer définitivement « ${p.titre} » ?`)) return
    const res = await fetch("/api/admin/publications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: p.slug }),
    })
    if (res.ok) {
      router.push("/admin/publications")
      router.refresh()
    }
  }

  return (
    <div className="min-h-svh bg-muted/30 p-4 md:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Administration
          </Link>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setApercu((a) => !a)}
            >
              {apercu ? <Pencil className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}
              {apercu ? "Modifier" : "Aperçu"}
            </Button>
            <Button size="sm" className="rounded-xl" onClick={enregistrer} disabled={enCours}>
              <Save className="mr-1 h-4 w-4" />
              {enCours ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </div>

        {message && <p className="mb-3 text-sm font-medium">{message}</p>}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[230px_1fr]">
          {/* Palette de blocs */}
          {!apercu && (
            <aside className="lg:sticky lg:top-4 lg:self-start">
              <Card className="rounded-2xl">
                <CardContent className="p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Ajouter au document
                  </p>
                  <div className="grid grid-cols-3 gap-2 lg:grid-cols-2">
                    {PALETTE.map((p) => (
                      <button
                        key={p.type}
                        type="button"
                        onClick={() => ajouter(p.neuf())}
                        className="flex flex-col items-center gap-1 rounded-xl border border-border bg-white p-3 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                      >
                        <p.icone className="h-5 w-5" />
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Cliquez sur un élément pour l’ajouter en bas du document,
                    puis modifiez-le directement.
                  </p>
                </CardContent>
              </Card>
            </aside>
          )}

          {/* Document */}
          <main>
            <Card className="rounded-2xl">
              <CardContent className="p-4 md:p-6">
                {/* En-tête du document */}
                <div className="mb-6 grid grid-cols-1 gap-3 border-b border-border pb-5 sm:grid-cols-[1fr_200px]">
                  <Input
                    value={titre}
                    onChange={(e) => setTitre(e.target.value)}
                    placeholder="Titre de la publication"
                    className="text-lg font-semibold"
                  />
                  <Input
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    placeholder="Date (ex. Septembre 2026)"
                  />
                  <label className="flex items-center gap-2 text-sm sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={publiee}
                      onChange={(e) => setPubliee(e.target.checked)}
                      className="h-4 w-4"
                    />
                    Publier sur le site (sinon : brouillon, visible de vous seul)
                  </label>
                </div>

                {/* Blocs */}
                {apercu ? (
                  <div className="space-y-5">
                    {blocs.map((b, i) => (
                      <BlocRendu key={i} bloc={b} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {blocs.map((bloc, i) => (
                      <div
                        key={i}
                        onClick={() => setSelection(i)}
                        className={`rounded-2xl border p-3 transition-colors ${
                          selection === i ? "border-primary bg-primary/5" : "border-border"
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {PALETTE.find((p) => p.type === bloc.type)?.label}
                          </span>
                          <span className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => deplacer(i, -1)}
                              disabled={i === 0}
                              aria-label="Monter"
                              className="rounded-lg border border-border p-1 disabled:opacity-30"
                            >
                              <ChevronUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deplacer(i, 1)}
                              disabled={i === blocs.length - 1}
                              aria-label="Descendre"
                              className="rounded-lg border border-border p-1 disabled:opacity-30"
                            >
                              <ChevronDown className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => supprimer(i)}
                              aria-label="Supprimer le bloc"
                              className="rounded-lg border border-border p-1 text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </span>
                        </div>

                        {bloc.type === "titre" && (
                          <Input
                            value={bloc.texte}
                            onChange={(e) => maj(i, { texte: e.target.value } as Partial<Bloc>)}
                            className="font-semibold"
                          />
                        )}
                        {bloc.type === "texte" && (
                          <Textarea
                            value={bloc.texte}
                            onChange={(e) => maj(i, { texte: e.target.value } as Partial<Bloc>)}
                            rows={5}
                          />
                        )}
                        {bloc.type === "image" && (
                          <div className="space-y-2">
                            {bloc.src && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={bloc.src}
                                alt=""
                                className="max-h-56 w-full rounded-xl border border-border object-cover"
                              />
                            )}
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0]
                                if (f) televerser(i, f)
                              }}
                            />
                            <Input
                              value={bloc.legende ?? ""}
                              onChange={(e) => maj(i, { legende: e.target.value } as Partial<Bloc>)}
                              placeholder="Légende (facultatif)"
                            />
                          </div>
                        )}
                        {bloc.type === "galerie" && (
                          <div className="space-y-2">
                            {bloc.photos.length > 0 && (
                              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                {bloc.photos.map((p) => (
                                  <div key={p} className="relative">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={p}
                                      alt=""
                                      className="h-20 w-full rounded-lg border border-border object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => retirerPhoto(i, p)}
                                      aria-label="Retirer cette photo"
                                      className="absolute -right-1 -top-1 rounded-full bg-white p-1 text-destructive shadow"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                            <Input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) => {
                                const f = e.target.files
                                if (f && f.length) televerserGalerie(i, f)
                                e.target.value = ""
                              }}
                            />
                            <div className="flex flex-wrap items-center gap-3">
                              <label className="text-sm">
                                Photos par ligne :{" "}
                                <select
                                  value={bloc.colonnes ?? 3}
                                  onChange={(e) =>
                                    maj(i, { colonnes: Number(e.target.value) as 2 | 3 } as Partial<Bloc>)
                                  }
                                  className="rounded-lg border border-border bg-white px-2 py-1"
                                >
                                  <option value={2}>2</option>
                                  <option value={3}>3</option>
                                </select>
                              </label>
                              <Input
                                value={bloc.legende ?? ""}
                                onChange={(e) => maj(i, { legende: e.target.value } as Partial<Bloc>)}
                                placeholder="Légende (facultatif)"
                                className="max-w-xs"
                              />
                            </div>
                          </div>
                        )}
                        {bloc.type === "bouton" && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <Input
                              value={bloc.texte}
                              onChange={(e) => maj(i, { texte: e.target.value } as Partial<Bloc>)}
                              placeholder="Texte du bouton"
                            />
                            <Input
                              value={bloc.lien}
                              onChange={(e) => maj(i, { lien: e.target.value } as Partial<Bloc>)}
                              placeholder="Lien (ex. /activites/yoga ou https://…)"
                            />
                          </div>
                        )}
                        {(bloc.type === "separateur" || bloc.type === "espaceur") && (
                          <div className="py-2">
                            <BlocRendu bloc={bloc} />
                          </div>
                        )}
                      </div>
                    ))}

                    {blocs.length === 0 && (
                      <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                        Document vide — ajoutez un premier élément depuis la
                        colonne de gauche (Titre, Texte, Image…).
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Publications existantes */}
            <div className="mt-8">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <Plus className="h-4 w-4" /> Mes publications ({publications.length})
              </h2>
              <div className="space-y-2">
                {publications.map((p) => (
                  <div
                    key={p.slug}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {p.titre}{" "}
                        {!p.publiee && (
                          <span className="ml-1 rounded-lg bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                            brouillon
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{p.date}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={`/admin/publications?slug=${p.slug}`}
                        className="rounded-xl border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                      >
                        Modifier
                      </Link>
                      {p.publiee && (
                        <Link
                          href={`/publications/${p.slug}`}
                          target="_blank"
                          className="rounded-xl border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                        >
                          Voir
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => supprimerPublication(p)}
                        aria-label="Supprimer"
                        className="rounded-xl border border-border p-1.5 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {publications.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Aucune publication enregistrée.
                  </p>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
