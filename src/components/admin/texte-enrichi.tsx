"use client"

import * as React from "react"
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Superscript,
  Subscript,
  Link2,
  List,
  ListOrdered,
  Palette,
  Highlighter,
  Eraser,
} from "lucide-react"

const POLICES = ["Arial", "Verdana", "Georgia", "Times New Roman", "Courier New"]
// execCommand n'accepte que les tailles 1 à 7 : on les présente en points.
const TAILLES = [
  { valeur: "2", label: "10" },
  { valeur: "3", label: "12" },
  { valeur: "4", label: "14" },
  { valeur: "5", label: "18" },
  { valeur: "6", label: "24" },
  { valeur: "7", label: "32" },
]

function Bouton({
  titre,
  onClick,
  children,
}: {
  titre: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={titre}
      aria-label={titre}
      onMouseDown={(e) => e.preventDefault()} // garde la sélection du texte
      onClick={onClick}
      className="rounded-lg border border-transparent p-1.5 hover:border-border hover:bg-white"
    >
      {children}
    </button>
  )
}

export function TexteEnrichi({
  valeur,
  onChange,
}: {
  valeur: string
  onChange: (html: string) => void
}) {
  const zone = React.useRef<HTMLDivElement>(null)

  // On n'écrit dans la zone que si le contenu diffère, pour ne pas
  // déplacer le curseur pendant la saisie.
  React.useEffect(() => {
    if (zone.current && zone.current.innerHTML !== valeur) {
      zone.current.innerHTML = valeur
    }
  }, [valeur])

  function commande(nom: string, argument?: string) {
    zone.current?.focus()
    document.execCommand(nom, false, argument)
    onChange(zone.current?.innerHTML ?? "")
  }

  function ajouterLien() {
    const url = window.prompt("Adresse du lien (https://… ou /page-du-site)")
    if (url) commande("createLink", url)
  }

  return (
    <div className="rounded-xl border border-border bg-white">
      {/* Barre d'outils */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-1.5">
        <select
          aria-label="Police"
          defaultValue=""
          onChange={(e) => e.target.value && commande("fontName", e.target.value)}
          className="rounded-lg border border-border bg-white px-2 py-1 text-xs"
        >
          <option value="">Police</option>
          {POLICES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          aria-label="Taille du texte"
          defaultValue=""
          onChange={(e) => e.target.value && commande("fontSize", e.target.value)}
          className="rounded-lg border border-border bg-white px-2 py-1 text-xs"
        >
          <option value="">Taille</option>
          {TAILLES.map((t) => (
            <option key={t.valeur} value={t.valeur}>
              {t.label}
            </option>
          ))}
        </select>

        <label title="Couleur du texte" className="cursor-pointer rounded-lg p-1.5 hover:bg-white">
          <Palette className="h-4 w-4" />
          <input
            type="color"
            className="sr-only"
            onChange={(e) => commande("foreColor", e.target.value)}
          />
        </label>
        <label title="Surlignage" className="cursor-pointer rounded-lg p-1.5 hover:bg-white">
          <Highlighter className="h-4 w-4" />
          <input
            type="color"
            className="sr-only"
            onChange={(e) => commande("hiliteColor", e.target.value)}
          />
        </label>

        <span className="mx-1 h-5 w-px bg-border" />
        <Bouton titre="Gras" onClick={() => commande("bold")}>
          <Bold className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Italique" onClick={() => commande("italic")}>
          <Italic className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Souligné" onClick={() => commande("underline")}>
          <Underline className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Barré" onClick={() => commande("strikeThrough")}>
          <Strikethrough className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Exposant" onClick={() => commande("superscript")}>
          <Superscript className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Indice" onClick={() => commande("subscript")}>
          <Subscript className="h-4 w-4" />
        </Bouton>

        <span className="mx-1 h-5 w-px bg-border" />
        <Bouton titre="Lien" onClick={ajouterLien}>
          <Link2 className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Liste à puces" onClick={() => commande("insertUnorderedList")}>
          <List className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Liste numérotée" onClick={() => commande("insertOrderedList")}>
          <ListOrdered className="h-4 w-4" />
        </Bouton>
        <Bouton titre="Effacer la mise en forme" onClick={() => commande("removeFormat")}>
          <Eraser className="h-4 w-4" />
        </Bouton>
      </div>

      {/* Zone de saisie */}
      <div
        ref={zone}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="prose-sm min-h-[140px] p-3 outline-none [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
      />
    </div>
  )
}
