"use client"

import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
} from "lucide-react"
import type { BlocStyle } from "@/content/publications"

const ALIGNEMENTS = [
  { valeur: "left", icone: AlignLeft, titre: "Aligner à gauche" },
  { valeur: "center", icone: AlignCenter, titre: "Centrer" },
  { valeur: "right", icone: AlignRight, titre: "Aligner à droite" },
  { valeur: "justify", icone: AlignJustify, titre: "Justifier" },
] as const

const COTES = [
  { valeur: "haut", label: "Haut" },
  { valeur: "droite", label: "Droite" },
  { valeur: "bas", label: "Bas" },
  { valeur: "gauche", label: "Gauche" },
] as const

export function PanneauStyle({
  style,
  onChange,
}: {
  style: BlocStyle
  onChange: (s: BlocStyle) => void
}) {
  const maj = (modif: Partial<BlocStyle>) => onChange({ ...style, ...modif })

  function basculerCote(cote: (typeof COTES)[number]["valeur"]) {
    const actuels = style.bordureCotes ?? ["haut", "droite", "bas", "gauche"]
    const nouveaux = actuels.includes(cote)
      ? actuels.filter((c) => c !== cote)
      : [...actuels, cote]
    maj({ bordureCotes: nouveaux })
  }

  const cotesActifs = style.bordureCotes ?? ["haut", "droite", "bas", "gauche"]

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-border bg-muted/30 p-3 text-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Mise en forme du bloc
      </p>

      {/* Alignement */}
      <div className="flex gap-1">
        {ALIGNEMENTS.map((a) => (
          <button
            key={a.valeur}
            type="button"
            title={a.titre}
            aria-label={a.titre}
            onClick={() => maj({ align: a.valeur })}
            className={`rounded-lg border p-2 ${
              (style.align ?? "left") === a.valeur
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-white"
            }`}
          >
            <a.icone className="h-4 w-4" />
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex items-center justify-between gap-2">
          Hauteur de l’interligne
          <select
            value={style.interligne ?? "1.5"}
            onChange={(e) => maj({ interligne: e.target.value })}
            className="rounded-lg border border-border bg-white px-2 py-1"
          >
            {["1", "1.15", "1.5", "2"].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center justify-between gap-2">
          Couleur du fond
          <span className="flex items-center gap-1">
            <input
              type="color"
              value={style.fond ?? "#ffffff"}
              onChange={(e) => maj({ fond: e.target.value })}
              className="h-7 w-10 cursor-pointer rounded border border-border"
            />
            {style.fond && (
              <button
                type="button"
                onClick={() => maj({ fond: undefined })}
                className="text-xs text-primary hover:underline"
              >
                aucun
              </button>
            )}
          </span>
        </label>

        <label className="flex items-center justify-between gap-2">
          Coins arrondis
          <input
            type="number"
            min={0}
            max={40}
            value={style.arrondi ?? 0}
            onChange={(e) => maj({ arrondi: Number(e.target.value) })}
            className="w-20 rounded-lg border border-border bg-white px-2 py-1"
          />
        </label>
      </div>

      {/* Bordure */}
      <div className="border-t border-border pt-3">
        <p className="mb-2 font-medium">Bordure</p>
        <div className="mb-2 flex flex-wrap gap-1">
          {COTES.map((c) => (
            <button
              key={c.valeur}
              type="button"
              onClick={() => basculerCote(c.valeur)}
              className={`rounded-lg border px-2 py-1 text-xs ${
                cotesActifs.includes(c.valeur)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-white text-muted-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex items-center justify-between gap-2">
            Épaisseur
            <input
              type="number"
              min={0}
              max={10}
              value={style.bordureEpaisseur ?? 0}
              onChange={(e) => maj({ bordureEpaisseur: Number(e.target.value) })}
              className="w-16 rounded-lg border border-border bg-white px-2 py-1"
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            Style
            <select
              value={style.bordureStyle ?? "solid"}
              onChange={(e) =>
                maj({ bordureStyle: e.target.value as BlocStyle["bordureStyle"] })
              }
              className="rounded-lg border border-border bg-white px-2 py-1"
            >
              <option value="solid">trait plein</option>
              <option value="dashed">tirets</option>
              <option value="dotted">pointillés</option>
            </select>
          </label>
          <label className="flex items-center justify-between gap-2">
            Couleur
            <input
              type="color"
              value={style.bordureCouleur ?? "#000000"}
              onChange={(e) => maj({ bordureCouleur: e.target.value })}
              className="h-7 w-10 cursor-pointer rounded border border-border"
            />
          </label>
        </div>
      </div>
    </div>
  )
}
