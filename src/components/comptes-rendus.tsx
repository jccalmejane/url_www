"use client"

import * as React from "react"
import { CalendarRange, FileText, Images } from "lucide-react"
import type { ComptesRendusActivite } from "@/content/comptes-rendus"

// Presque tous les comptes rendus sont des PDF, mais deux sont des diaporamas
// de photos. L'étiquette doit dire ce que le visiteur va vraiment ouvrir.
function format(fichier: string) {
  return fichier.toLowerCase().endsWith(".pptx")
    ? { nom: "Diaporama", Icone: Images }
    : { nom: "PDF", Icone: FileText }
}

// Comptes rendus de visites, navigables par saison : pastilles de saisons
// (défilement horizontal sur mobile), liste des documents de la saison choisie.
export default function ComptesRendus({ data }: { data: ComptesRendusActivite }) {
  const [saison, setSaison] = React.useState(data.saisons[0]?.saison)
  const active = data.saisons.find((s) => s.saison === saison)

  if (data.saisons.length === 0) return null

  return (
    <div className="mt-12">
      <h3 className="mb-1 text-center text-2xl font-bold">
        Comptes rendus des visites
      </h3>
      <p className="mb-4 text-center text-sm text-muted-foreground">
        Vingt ans de sorties racontées — choisissez une saison.
        {data.calendrier && (
          <>
            {" "}
            <a
              href={data.calendrier}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <CalendarRange className="h-3.5 w-3.5" /> Calendrier historique (PDF)
            </a>
          </>
        )}
      </p>

      {/* Pastilles de saisons */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Saisons">
        {data.saisons.map((s) => (
          <button
            key={s.saison}
            type="button"
            role="tab"
            aria-selected={s.saison === saison}
            onClick={() => setSaison(s.saison)}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors ${
              s.saison === saison
                ? "bg-primary text-white"
                : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
            }`}
          >
            {s.saison}
          </button>
        ))}
      </div>

      {/* Documents de la saison choisie */}
      <div className="space-y-2">
        {active?.documents.map((d) => {
          const { nom, Icone } = format(d.fichier)
          return (
          <a
            key={d.fichier}
            href={d.fichier}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white/80 p-2 pr-4 transition-colors hover:bg-muted"
          >
            <span className="flex min-w-0 items-center gap-3">
              {d.vignette ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={d.vignette}
                  alt=""
                  loading="lazy"
                  className="h-16 w-24 shrink-0 rounded-xl border border-border object-cover"
                />
              ) : (
                <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <Icone className="h-6 w-6 text-primary/60" />
                </span>
              )}
              {d.date && (
                <span className="shrink-0 rounded-lg bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
                  {d.date}
                </span>
              )}
              <span className="truncate font-medium">{d.titre}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-sm text-primary">
              <Icone className="h-4 w-4" /> {nom}
            </span>
          </a>
          )
        })}
      </div>
    </div>
  )
}
