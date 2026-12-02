"use client"

// Zone centrale de l'éditeur : la lettre telle qu'elle sera vue, avec
// sélection des blocs, barre d'outils du bloc et glisser-déposer.
import * as React from "react"
import { ChevronDown, ChevronUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react"
import type { Bloc, BlocColonnes } from "@/content/publications"
import { MARGE, blocHtml, type OptionsRendu, type ThemeComplet } from "@/lib/newsletter-rendu"
import { SectionColonnes } from "@/components/publication-render"
import { lire, liste, memePosition, nomDuBloc, type Conteneur, type Position } from "./blocs"

export type Glisse = { type: "bloc"; de: Position } | { type: "nouveau"; neuf: () => Bloc } | null

type Props = {
  blocs: Bloc[]
  t: ThemeComplet
  selection: Position | null
  cible: Position | null
  glisse: Glisse
  setGlisse: (g: Glisse) => void
  onSelection: (p: Position | null) => void
  onCible: (p: Position) => void
  onDeposer: (vers: Position) => void
  onMonter: (p: Position) => void
  onDescendre: (p: Position) => void
  onDupliquer: (p: Position) => void
  onSupprimer: (p: Position) => void
}

// Fine bande entre deux blocs, qui s'élargit quand on glisse un bloc dessus
function ZoneDepot({
  actif,
  interdit,
  onDeposer,
}: {
  actif: boolean
  interdit?: boolean
  onDeposer: () => void
}) {
  const [survol, setSurvol] = React.useState(false)
  if (!actif || interdit) return <div className="h-1" />
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setSurvol(true)
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setSurvol(false)
        onDeposer()
      }}
      className={`mx-2 rounded-full transition-all ${
        survol ? "my-1 h-3 bg-primary" : "my-0.5 h-1.5 bg-primary/25"
      }`}
    />
  )
}

function BarreOutils({
  p,
  nom,
  premier,
  dernier,
  props,
}: {
  p: Position
  nom: string
  premier: boolean
  dernier: boolean
  props: Props
}) {
  const btn = "rounded-md p-1 hover:bg-white/20 disabled:opacity-30"
  const stop = (f: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    f()
  }
  return (
    <div className="absolute -top-3 right-2 z-20 flex items-center gap-0.5 rounded-lg bg-primary px-1.5 py-0.5 text-white shadow-md">
      <GripVertical className="h-3.5 w-3.5 cursor-grab opacity-70" aria-hidden />
      <span className="mr-1 text-[11px] font-semibold">{nom}</span>
      <button type="button" title="Monter" aria-label="Monter" disabled={premier} onClick={stop(() => props.onMonter(p))} className={btn}>
        <ChevronUp className="h-3.5 w-3.5" />
      </button>
      <button type="button" title="Descendre" aria-label="Descendre" disabled={dernier} onClick={stop(() => props.onDescendre(p))} className={btn}>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      <button type="button" title="Dupliquer" aria-label="Dupliquer" onClick={stop(() => props.onDupliquer(p))} className={btn}>
        <Copy className="h-3.5 w-3.5" />
      </button>
      <button type="button" title="Supprimer" aria-label="Supprimer" onClick={stop(() => props.onSupprimer(p))} className={btn}>
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

// Enveloppe d'un bloc : sélection, survol, glisser
function Enveloppe({
  p,
  bloc,
  total,
  props,
  children,
  className = "",
  style,
}: {
  p: Position
  bloc: Bloc
  total: number
  props: Props
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  const choisi = memePosition(props.selection, p)
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.stopPropagation()
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", "bloc")
        props.setGlisse({ type: "bloc", de: p })
      }}
      onDragEnd={() => props.setGlisse(null)}
      onClick={(e) => {
        // Pas de navigation quand on clique un lien ou un bouton de la lettre
        e.preventDefault()
        e.stopPropagation()
        props.onSelection(p)
      }}
      className={`group relative cursor-pointer rounded-sm outline-offset-2 transition-[outline] ${
        choisi
          ? "outline outline-2 outline-primary"
          : "hover:outline hover:outline-1 hover:outline-dashed hover:outline-primary/60"
      } ${className}`}
      style={style}
    >
      {choisi && (
        <BarreOutils p={p} nom={nomDuBloc(bloc)} premier={p.index === 0} dernier={p.index === total - 1} props={props} />
      )}
      {children}
    </div>
  )
}

function ListeBlocs({
  conteneur,
  o,
  props,
}: {
  conteneur: Conteneur
  o: OptionsRendu
  props: Props
}) {
  const blocs = liste(props.blocs, conteneur)
  const enGlisse = props.glisse !== null
  // Une section en colonnes ne peut pas être déposée dans une colonne
  const g = props.glisse
  const glisseColonnes =
    g?.type === "bloc" ? lire(props.blocs, g.de)?.type === "colonnes" : g?.type === "nouveau" && g.neuf().type === "colonnes"
  const interdit = conteneur !== null && glisseColonnes

  if (conteneur !== null && blocs.length === 0) {
    const p: Position = { conteneur, index: 0 }
    const choisi = memePosition(props.cible, p)
    return (
      <div
        onClick={(e) => {
          e.stopPropagation()
          props.onCible(p)
        }}
        onDragOver={(e) => !interdit && e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (!interdit) props.onDeposer(p)
        }}
        className={`flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed p-3 text-center text-xs ${
          choisi ? "border-primary bg-primary/5 text-primary" : "border-slate-300 text-slate-400 hover:border-primary/60"
        }`}
      >
        <Plus className="h-4 w-4" />
        {choisi ? "Choisissez un élément à gauche" : "Colonne vide : cliquez ou déposez un élément"}
      </div>
    )
  }

  return (
    <div>
      {blocs.map((bloc, i) => {
        const p: Position = { conteneur, index: i }
        return (
          <React.Fragment key={i}>
            <ZoneDepot actif={enGlisse} interdit={interdit} onDeposer={() => props.onDeposer(p)} />
            {bloc.type === "colonnes" ? (
              <Enveloppe p={p} bloc={bloc} total={blocs.length} props={props} style={{ padding: `8px ${MARGE}px` }}>
                <SectionColonnes
                  bloc={bloc as BlocColonnes}
                  t={props.t}
                  o={o}
                  rendreColonne={(col, largeur) => (
                    <div className="rounded-sm outline outline-1 outline-dashed outline-slate-200">
                      <ListeBlocs conteneur={{ bloc: i, col }} o={{ ...o, largeur }} props={props} />
                    </div>
                  )}
                />
              </Enveloppe>
            ) : (
              <Enveloppe
                p={p}
                bloc={bloc}
                total={blocs.length}
                props={props}
                style={conteneur === null ? { padding: `8px ${MARGE}px` } : { padding: "4px 0" }}
              >
                <div dangerouslySetInnerHTML={{ __html: blocHtml(bloc, props.t, o) }} />
              </Enveloppe>
            )}
          </React.Fragment>
        )
      })}
      <ZoneDepot
        actif={enGlisse}
        interdit={interdit}
        onDeposer={() => props.onDeposer({ conteneur, index: blocs.length })}
      />
    </div>
  )
}

export function Canevas(props: Props) {
  const { t } = props
  const o: OptionsRendu = { origine: "", largeur: t.largeur - 2 * MARGE, editeur: true }
  return (
    <div
      className="rounded-2xl p-3 sm:p-6"
      style={{ backgroundColor: t.fondPage }}
      onClick={() => props.onSelection(null)}
    >
      <div
        className="lettre mx-auto py-4 shadow-sm"
        style={{ maxWidth: t.largeur, backgroundColor: t.fondContenu, color: t.couleurTexte }}
      >
        {props.blocs.length === 0 && props.glisse === null ? (
          <p className="m-6 rounded-xl border-2 border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            Lettre vide : cliquez sur un élément à gauche (ou glissez-le ici), ou partez du modèle
            « Lettre d’information ».
          </p>
        ) : (
          <ListeBlocs conteneur={null} o={o} props={props} />
        )}
      </div>
    </div>
  )
}
