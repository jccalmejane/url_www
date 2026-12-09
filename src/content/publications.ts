// Publications composées par les administrateurs avec l'éditeur par blocs
// (/admin/publications) : lettres d'information, communiqués, comptes rendus…
// Données dans data/content/publications.json.
// Lecture à l'exécution (voir activities.ts pour le pourquoi).
import { cache } from "react"
import { lireJson } from "@/lib/content-store"

// Mise en forme d'un bloc de texte (panneau de propriétés de l'éditeur)
export type BlocStyle = {
  align?: "left" | "center" | "right" | "justify"
  interligne?: string // "1" | "1.15" | "1.5" | "2"
  fond?: string // couleur de fond (#rrggbb)
  arrondi?: number // coins arrondis, en px
  bordureEpaisseur?: number
  bordureStyle?: "solid" | "dashed" | "dotted"
  bordureCouleur?: string
  bordureCotes?: ("haut" | "droite" | "bas" | "gauche")[]
}

export type Alignement = "left" | "center" | "right"

export type Reseau = "facebook" | "instagram" | "youtube" | "site" | "email"

// Blocs de contenu : utilisables seuls ou à l'intérieur d'une colonne.
export type BlocSimple =
  | {
      type: "titre"
      texte: string
      niveau?: 1 | 2 | 3 // grand, moyen, petit
      bandeau?: boolean // titre sur un bandeau de couleur (par défaut : oui)
      fond?: string // couleur du bandeau (par défaut : couleur principale)
      couleur?: string // couleur du texte
      align?: Alignement
      // Typographie propre au titre. Non renseignée : le titre suit la police
      // du document. La valeur doit être l'une de POLICES
      // (src/lib/newsletter-rendu.ts) ; toute autre est ignorée au rendu.
      police?: string
      gras?: boolean
      italique?: boolean
    }
  // `html` : texte mis en forme (gras, listes, couleurs…) ; `texte` reste
  // utilisé pour les anciens blocs sans mise en forme.
  | { type: "texte"; texte: string; html?: string; style?: BlocStyle }
  | {
      type: "image"
      src: string
      legende?: string
      alt?: string // description pour les malvoyants et si l'image est bloquée
      lien?: string // image cliquable
      largeur?: number // en % de la place disponible (par défaut 100)
      align?: Alignement
      arrondi?: number
    }
  | { type: "galerie"; photos: string[]; colonnes?: 2 | 3; legende?: string }
  | {
      type: "bouton"
      texte: string
      lien: string
      fond?: string
      couleur?: string
      align?: Alignement
      arrondi?: number
      pleineLargeur?: boolean
    }
  | {
      type: "separateur"
      couleur?: string
      epaisseur?: number
      style?: "solid" | "double" | "dashed" | "dotted"
    }
  | { type: "espaceur"; hauteur?: number }
  | {
      type: "agenda"
      lignes: { date: string; texte: string }[]
      couleurDate?: string
    }
  | { type: "video"; url: string; legende?: string }
  | { type: "reseaux"; liens: { reseau: Reseau; url: string }[]; align?: Alignement }
  | { type: "qrcode"; url: string; taille?: number; legende?: string; align?: Alignement }

// Mise en page sur plusieurs colonnes (proportions)
export type Disposition = "1-1" | "1-2" | "2-1" | "1-1-1" | "1-1-1-1"

export type BlocColonnes = {
  type: "colonnes"
  disposition: Disposition
  colonnes: BlocSimple[][]
  fond?: string // couleur de fond de la section
  alignVertical?: "top" | "middle" | "bottom"
}

export type Bloc = BlocSimple | BlocColonnes

// Apparence générale de la lettre
export type Theme = {
  fondPage?: string // autour de la lettre
  fondContenu?: string // fond de la lettre
  largeur?: number // en px (600 = standard des e-mails)
  police?: string
  couleurTexte?: string
  couleurPrincipale?: string // bandeaux de titre et boutons par défaut
  couleurLiens?: string
}

export type Publication = {
  slug: string // adresse de la page : /publications/<slug>
  titre: string
  date: string // affichage libre, ex. "Septembre 2026"
  publiee: boolean // brouillon tant que false
  blocs: Bloc[]
  theme?: Theme
  resume?: string // texte d'aperçu affiché par les messageries sous l'objet
  // Activité à laquelle la publication se rattache (slug). Renseigné pour un
  // compte rendu de sortie : la publication s'affiche alors sur la page de
  // cette activité, et son responsable peut la composer lui-même.
  activite?: string
}

export const lirePublications = cache(
  async (): Promise<Publication[]> => lireJson<Publication[]>("publications.json")
)

export const lirePublicationParSlug = cache(
  async (): Promise<Map<string, Publication>> =>
    new Map((await lirePublications()).map((p) => [p.slug, p]))
)

export const lirePublicationsPubliees = cache(async (): Promise<Publication[]> =>
  (await lirePublications()).filter((p) => p.publiee)
)

/** Comptes rendus publiés d'une activité, du plus récent au plus ancien. */
export const lirePublicationsDActivite = cache(
  async (slug: string): Promise<Publication[]> =>
    (await lirePublicationsPubliees()).filter((p) => p.activite === slug)
)
