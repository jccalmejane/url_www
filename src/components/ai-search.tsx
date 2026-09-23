"use client"

import * as React from "react"
import Link from "next/link"
import { Loader2, Search, Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// Transforme les chemins (/activites/yoga) et adresses web de la réponse
// en liens cliquables.
function AvecLiens({ texte }: { texte: string }) {
  const morceaux = texte.split(/(https?:\/\/[^\s)]+|\/[a-z0-9\-/#]+[a-z0-9])/g)
  return (
    <>
      {morceaux.map((m, i) => {
        if (/^https?:\/\//.test(m)) {
          return (
            <a key={i} href={m} target="_blank" rel="noopener noreferrer" className="text-primary underline">
              {m}
            </a>
          )
        }
        if (/^\/[a-z0-9\-/#]/.test(m)) {
          return (
            <Link key={i} href={m} className="text-primary underline">
              {m}
            </Link>
          )
        }
        return <React.Fragment key={i}>{m}</React.Fragment>
      })}
    </>
  )
}

// Barre de recherche IA intégrée au bandeau supérieur : la réponse
// apparaît dans un panneau flottant sous la barre.
export default function AiSearch() {
  const [question, setQuestion] = React.useState("")
  const [reponse, setReponse] = React.useState("")
  const [erreur, setErreur] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)
  const ouvert = enCours || !!reponse || !!erreur

  function fermer() {
    setReponse("")
    setErreur("")
  }

  async function demander(e: React.FormEvent) {
    e.preventDefault()
    if (question.trim().length < 3 || enCours) return
    setEnCours(true)
    setReponse("")
    setErreur("")
    try {
      const res = await fetch("/api/recherche", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      })
      const data = await res.json()
      if (res.ok) setReponse(data.reponse)
      else setErreur(data.erreur ?? "L'assistant est momentanément indisponible.")
    } catch {
      setErreur("L'assistant est momentanément indisponible.")
    }
    setEnCours(false)
  }

  return (
    <div className="relative mx-auto max-w-2xl">
      <form onSubmit={demander} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Une question ? Horaires, tarifs, activités… demandez !"
            className="h-9 rounded-2xl bg-white pl-9"
            maxLength={300}
            aria-label="Poser une question sur l'association"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          className="rounded-2xl bg-accent text-accent-foreground hover:bg-accent/85"
          disabled={enCours}
        >
          {enCours ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          <span className="ml-1 hidden sm:inline">Rechercher</span>
        </Button>
      </form>

      {ouvert && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-border bg-white p-4 text-sm shadow-lg">
          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer la réponse"
            className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
          {enCours && (
            <p className="text-muted-foreground">L’assistant cherche dans le site…</p>
          )}
          {reponse && (
            <p className="whitespace-pre-line pr-6">
              <AvecLiens texte={reponse} />
            </p>
          )}
          {erreur && <p className="pr-6 text-destructive">{erreur}</p>}
        </div>
      )}
    </div>
  )
}
