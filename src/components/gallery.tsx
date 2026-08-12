"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { Container, SectionTitle } from "@/components/primitives"
import { galleryPhotos } from "@/content/gallery"

export default function Gallery() {
  const [index, setIndex] = React.useState<number | null>(null)
  const count = galleryPhotos.length

  const close = React.useCallback(() => setIndex(null), [])
  const prev = React.useCallback(
    () => setIndex((i) => (i === null ? i : (i + count - 1) % count)),
    [count]
  )
  const next = React.useCallback(
    () => setIndex((i) => (i === null ? i : (i + 1) % count)),
    [count]
  )

  // Navigation au clavier quand la visionneuse est ouverte
  React.useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close()
      if (e.key === "ArrowLeft") prev()
      if (e.key === "ArrowRight") next()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [index, close, prev, next])

  return (
    <section id="galerie" className="border-y border-border bg-muted/30 py-16 md:py-24">
      <Container>
        <SectionTitle
          kicker="Souvenirs"
          title="Galerie photos"
          subtitle="Un aperçu de nos ateliers et sorties — cliquez sur une photo pour l'agrandir."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-6">
          {galleryPhotos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              onClick={() => setIndex(i)}
              className="overflow-hidden rounded-2xl border border-border focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Agrandir la photo ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.src}
                alt={`Photo ${i + 1}`}
                loading="lazy"
                className={`h-40 w-full transition-transform duration-300 hover:scale-105 ${
                  p.contain ? "bg-white object-contain" : "object-cover"
                }`}
              />
            </button>
          ))}
        </div>
      </Container>

      {/* Visionneuse plein écran */}
      {index !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label="Visionneuse de photos"
        >
          <button
            type="button"
            onClick={close}
            aria-label="Fermer"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              prev()
            }}
            aria-label="Photo précédente"
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/25 md:left-6 md:p-3"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={galleryPhotos[index].src}
            alt={`Photo ${index + 1} sur ${count}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[85vw] rounded-lg bg-white object-contain"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              next()
            }}
            aria-label="Photo suivante"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/25 md:right-6 md:p-3"
          >
            <ChevronRight className="h-7 w-7" />
          </button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-sm text-white">
            {index + 1} / {count}
          </div>
        </div>
      )}
    </section>
  )
}
