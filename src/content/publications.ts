// Publications composées par les administrateurs avec l'éditeur par blocs
// (/admin/publications) : lettres d'information, communiqués, comptes rendus…
// Données dans data/content/publications.json.
import data from "../../data/content/publications.json"

export type Bloc =
  | { type: "titre"; texte: string }
  | { type: "texte"; texte: string }
  | { type: "image"; src: string; legende?: string }
  | { type: "galerie"; photos: string[]; colonnes?: 2 | 3; legende?: string }
  | { type: "bouton"; texte: string; lien: string }
  | { type: "separateur" }
  | { type: "espaceur" }

export type Publication = {
  slug: string // adresse de la page : /publications/<slug>
  titre: string
  date: string // affichage libre, ex. "Septembre 2026"
  publiee: boolean // brouillon tant que false
  blocs: Bloc[]
}

export const publications: Publication[] = data as Publication[]

export const publicationBySlug = new Map(publications.map((p) => [p.slug, p]))

export const publicationsPubliees = publications.filter((p) => p.publiee)
