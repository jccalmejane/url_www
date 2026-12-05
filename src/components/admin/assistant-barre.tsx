"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Loader2,
  Sparkles,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Proposition } from "@/lib/assistant-admin"

// Barre d'assistance de l'administration.
//
// Déroulé, et il est volontairement en deux temps : on écrit ce qu'on veut en
// français, l'assistant prépare, on RELIT, on corrige si besoin, puis on
// valide. Rien n'est enregistré tant que le bouton de validation n'a pas été
// pressé — l'assistant ne fait jamais le geste à la place de la personne.
//
// L'exécution passe par les routes d'administration habituelles, désignées par
// le serveur (jamais par le modèle) : les mêmes contrôles de droits et les
// mêmes validations s'appliquent qu'en passant par les formulaires.

// Exemples d'amorce. Ils ne nomment que des activités qui existent vraiment :
// un exemple qui échoue au premier essai apprend à se méfier de la barre.
const EXEMPLES = [
  "Ajoute une sortie au château de Breteuil le 12 avril, départ à 14 h du parking de la mairie",
  "Les horaires du yoga passent au mardi 18 h 30",
  "Où est-ce que je publie la lettre d'information ?",
  "Quelle différence entre suspendre et supprimer une activité ?",
]

export function AssistantBarre() {
  const router = useRouter()
  const [demande, setDemande] = React.useState("")
  const [proposition, setProposition] = React.useState<Proposition | null>(null)
  const [valeurs, setValeurs] = React.useState<Record<string, string>>({})
  const [erreur, setErreur] = React.useState("")
  const [lienErreur, setLienErreur] = React.useState("")
  const [reussite, setReussite] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)
  const [enregistrement, setEnregistrement] = React.useState(false)

  function toutFermer() {
    setProposition(null)
    setValeurs({})
    setErreur("")
    setLienErreur("")
    setReussite("")
  }

  async function preparer(e: React.FormEvent) {
    e.preventDefault()
    if (demande.trim().length < 5 || enCours) return
    setEnCours(true)
    toutFermer()
    try {
      const res = await fetch("/api/admin/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demande }),
      })
      const data = await res.json()
      if (res.ok && data.proposition) {
        const p = data.proposition as Proposition
        setProposition(p)
        setValeurs(Object.fromEntries(p.champs.map((c) => [c.nom, c.valeur])))
      } else {
        setErreur(data.erreur ?? "L'assistant est momentanément indisponible.")
        setLienErreur(data.lien ?? "")
      }
    } catch {
      setErreur("L'assistant est momentanément indisponible.")
    }
    setEnCours(false)
  }

  async function valider() {
    if (!proposition?.execution || enregistrement) return
    const { methode, url, corps, fixes } = proposition.execution

    const manquant = proposition.champs.find(
      (c) => c.obligatoire && !valeurs[c.nom]?.trim()
    )
    if (manquant) {
      setErreur(`Il manque : ${manquant.libelle}.`)
      return
    }

    setEnregistrement(true)
    setErreur("")
    try {
      let init: RequestInit
      if (corps === "formulaire") {
        const form = new FormData()
        for (const [cle, valeur] of Object.entries(fixes)) form.append(cle, String(valeur))
        for (const [cle, valeur] of Object.entries(valeurs)) form.append(cle, valeur)
        init = { method: methode, body: form }
      } else {
        init = {
          method: methode,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...fixes, ...valeurs }),
        }
      }

      const res = await fetch(url, init)
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setProposition(null)
        setValeurs({})
        setDemande("")
        setReussite("C'est enregistré, et déjà en ligne sur le site.")
        router.refresh()
      } else {
        setErreur(data.erreur ?? "L'enregistrement a échoué.")
      }
    } catch {
      setErreur("L'enregistrement a échoué.")
    }
    setEnregistrement(false)
  }

  const aQuelqueChoseAMontrer = !!proposition || !!erreur || !!reussite || enCours

  return (
    <div className="mb-6">
      <form onSubmit={preparer} className="flex items-start gap-2">
        <div className="relative flex-1">
          <Sparkles className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-primary" />
          <Textarea
            value={demande}
            onChange={(e) => setDemande(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                preparer(e)
              }
            }}
            placeholder="Dites ce que vous voulez faire, en français : « ajoute une sortie au château le 12 avril »"
            className="min-h-[46px] resize-none rounded-2xl bg-white pl-9 pt-2.5"
            maxLength={600}
            rows={1}
            aria-label="Demander quelque chose à l'assistant"
          />
        </div>
        <Button type="submit" className="h-[46px] rounded-2xl" disabled={enCours}>
          {enCours ? <Loader2 className="h-4 w-4 animate-spin" /> : "Préparer"}
        </Button>
      </form>

      {!aQuelqueChoseAMontrer && (
        <div className="mt-2 flex flex-wrap gap-2">
          {EXEMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setDemande(ex)}
              className="rounded-full border border-border bg-white px-3 py-1 text-xs text-muted-foreground hover:bg-muted"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {enCours && (
        <p className="mt-3 text-sm text-muted-foreground">
          L’assistant prépare votre demande…
        </p>
      )}

      {reussite && (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 p-3 text-sm">
          <Check className="h-4 w-4 shrink-0 text-primary" />
          <span>{reussite}</span>
        </div>
      )}

      {erreur && !proposition && (
        <div className="mt-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <p className="text-destructive">{erreur}</p>
          {lienErreur && (
            <Link
              href={lienErreur}
              className="mt-2 inline-flex items-center gap-1 text-primary underline"
            >
              Ouvrir la page concernée <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}

      {proposition && (
        <div className="mt-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-start justify-between gap-2">
            <h2 className="text-base font-semibold">{proposition.titre}</h2>
            <button
              type="button"
              onClick={toutFermer}
              aria-label="Abandonner cette proposition"
              className="rounded-full p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-sm whitespace-pre-line">{proposition.recapitulatif}</p>

          {proposition.avertissements.length > 0 && (
            <ul className="mt-3 space-y-1">
              {proposition.avertissements.map((a) => (
                <li key={a} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          )}

          {proposition.champs.length > 0 && (
            <div className="mt-4 grid gap-3">
              <p className="text-xs text-muted-foreground">
                Relisez, corrigez si besoin, puis validez.
              </p>
              {proposition.champs.map((c) => (
                <div key={c.nom}>
                  <label htmlFor={`a-${c.nom}`} className="mb-1 block text-xs font-medium">
                    {c.libelle}
                    {c.obligatoire && <span className="text-destructive"> *</span>}
                    {c.aide && (
                      <span className="ml-2 font-normal text-muted-foreground">{c.aide}</span>
                    )}
                  </label>
                  {c.type === "zone" ? (
                    <Textarea
                      id={`a-${c.nom}`}
                      value={valeurs[c.nom] ?? ""}
                      onChange={(e) => setValeurs((v) => ({ ...v, [c.nom]: e.target.value }))}
                      rows={3}
                    />
                  ) : c.type === "liste" ? (
                    <select
                      id={`a-${c.nom}`}
                      value={valeurs[c.nom] ?? ""}
                      onChange={(e) => setValeurs((v) => ({ ...v, [c.nom]: e.target.value }))}
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      {(c.options ?? []).map((o) => (
                        <option key={o} value={o}>
                          {o || "— aucune —"}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id={`a-${c.nom}`}
                      value={valeurs[c.nom] ?? ""}
                      onChange={(e) => setValeurs((v) => ({ ...v, [c.nom]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {erreur && <p className="mt-3 text-sm text-destructive">{erreur}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {proposition.execution ? (
              <>
                <Button onClick={valider} disabled={enregistrement} className="rounded-xl">
                  {enregistrement ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span className="ml-1">Valider et enregistrer</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={toutFermer}
                  className="rounded-xl"
                  disabled={enregistrement}
                >
                  Annuler
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={toutFermer} className="rounded-xl">
                J’ai compris
              </Button>
            )}
            {proposition.lien && (
              <Link
                href={proposition.lien}
                className="inline-flex items-center gap-1 text-sm text-primary underline"
              >
                Ouvrir la page <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
