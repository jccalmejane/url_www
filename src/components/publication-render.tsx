import Link from "next/link"
import type { Bloc } from "@/content/publications"

// Rendu d'un bloc — utilisé à l'identique dans l'éditeur (aperçu) et sur
// la page publique, pour que l'administrateur voie exactement le résultat.
export function BlocRendu({ bloc }: { bloc: Bloc }) {
  switch (bloc.type) {
    case "titre":
      return (
        <h2 className="rounded-xl bg-primary px-4 py-2 text-xl font-bold text-white">
          {bloc.texte}
        </h2>
      )
    case "texte":
      return (
        <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
          {bloc.texte}
        </p>
      )
    case "image":
      return (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bloc.src}
            alt={bloc.legende ?? ""}
            className="w-full rounded-2xl border border-border"
          />
          {bloc.legende && (
            <figcaption className="mt-2 text-center text-sm italic text-muted-foreground">
              {bloc.legende}
            </figcaption>
          )}
        </figure>
      )
    case "galerie": {
      const cols = bloc.colonnes === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
      if (bloc.photos.length === 0) return null
      return (
        <figure>
          <div className={`grid grid-cols-2 gap-3 ${cols}`}>
            {bloc.photos.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt=""
                loading="lazy"
                className="h-40 w-full rounded-xl border border-border object-cover"
              />
            ))}
          </div>
          {bloc.legende && (
            <figcaption className="mt-2 text-center text-sm italic text-muted-foreground">
              {bloc.legende}
            </figcaption>
          )}
        </figure>
      )
    }
    case "bouton": {
      const interne = bloc.lien.startsWith("/")
      const classe =
        "inline-flex items-center rounded-2xl bg-accent px-5 py-2.5 font-semibold text-accent-foreground shadow-sm hover:bg-accent/85"
      return (
        <p className="text-center">
          {interne ? (
            <Link href={bloc.lien} className={classe}>
              {bloc.texte}
            </Link>
          ) : (
            <a href={bloc.lien} target="_blank" rel="noopener noreferrer" className={classe}>
              {bloc.texte}
            </a>
          )}
        </p>
      )
    }
    case "separateur":
      return <hr className="border-t-2 border-border" />
    case "espaceur":
      return <div className="h-8" />
  }
}

export default function PublicationRendu({ blocs }: { blocs: Bloc[] }) {
  return (
    <div className="space-y-5">
      {blocs.map((b, i) => (
        <BlocRendu key={i} bloc={b} />
      ))}
    </div>
  )
}
