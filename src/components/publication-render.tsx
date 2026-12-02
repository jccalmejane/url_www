import type { Bloc, BlocColonnes, Theme } from "@/content/publications"
import {
  ECART,
  MARGE,
  PROPORTIONS,
  blocHtml,
  largeursColonnes,
  themeComplet,
  type OptionsRendu,
  type ThemeComplet,
} from "@/lib/newsletter-rendu"

// Rendu d'une publication sur le site. Chaque bloc est produit par le même
// moteur que l'éditeur et l'export e-mail (src/lib/newsletter-rendu.ts),
// pour que l'administrateur voie exactement le résultat.

export function SectionColonnes({
  bloc,
  t,
  o,
  rendreColonne,
}: {
  bloc: BlocColonnes
  t: ThemeComplet
  o: OptionsRendu
  // Permet à l'éditeur de remplacer le contenu d'une colonne
  rendreColonne?: (col: number, largeur: number) => React.ReactNode
}) {
  const fond = bloc.fond || undefined
  const pad = fond ? 12 : 0
  const largeurs = largeursColonnes(bloc.disposition, o.largeur - 2 * pad)
  const align =
    bloc.alignVertical === "middle" ? "center" : bloc.alignVertical === "bottom" ? "end" : "start"
  return (
    <div
      className="lettre-colonnes"
      style={{
        display: "grid",
        gridTemplateColumns: PROPORTIONS[bloc.disposition].map((p) => `${p}fr`).join(" "),
        gap: ECART,
        alignItems: align,
        backgroundColor: fond,
        padding: pad,
      }}
    >
      {largeurs.map((w, i) => (
        <div key={i} className="min-w-0">
          {rendreColonne ? (
            rendreColonne(i, w)
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: ECART }}>
              {(bloc.colonnes[i] ?? []).map((b, j) => (
                <div key={j} dangerouslySetInnerHTML={{ __html: blocHtml(b, t, { ...o, largeur: w }) }} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default function PublicationRendu({ blocs, theme }: { blocs: Bloc[]; theme?: Theme }) {
  const t = themeComplet(theme)
  const o: OptionsRendu = { origine: "", largeur: t.largeur - 2 * MARGE }
  return (
    <div className="rounded-2xl p-2 sm:p-4" style={{ backgroundColor: t.fondPage }}>
      <div
        className="lettre mx-auto py-4"
        style={{ maxWidth: t.largeur, backgroundColor: t.fondContenu, color: t.couleurTexte }}
      >
        {blocs.map((b, i) => (
          <div key={i} className="lettre-bloc" style={{ padding: `8px ${MARGE}px` }}>
            {b.type === "colonnes" ? (
              <SectionColonnes bloc={b} t={t} o={o} />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: blocHtml(b, t, o) }} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
