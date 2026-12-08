// Éditeur de publications : catalogue des blocs, modèle de lettre et
// opérations sur l'arborescence (blocs de premier niveau + colonnes).
import {
  CalendarDays,
  Columns2,
  Columns3,
  Columns4,
  Heading,
  Image as ImageIcon,
  Images,
  LayoutPanelLeft,
  Minus,
  MousePointerClick,
  MoveVertical,
  QrCode,
  Share2,
  Type,
  Video,
} from "lucide-react"
import type { ElementType } from "react"
import type { Bloc, BlocColonnes, BlocSimple, Disposition, Publication } from "@/content/publications"

// Couleurs de l'Union proposées dans tous les sélecteurs de couleur
export const NUANCIER = [
  "#6d3cc1", // violet du site
  "#6a3db8",
  "#d32f2f",
  "#ef5350",
  "#ff9800",
  "#fda01f",
  "#ffeb3b",
  "#4caf50",
  "#009688",
  "#607d8b",
  "#a1887f",
  "#333333",
  "#ffffff",
]

type Entree = { label: string; icone: ElementType; neuf: () => Bloc }

export const BLOCS_CONTENU: Record<BlocSimple["type"], Entree> = {
  titre: { label: "Titre", icone: Heading, neuf: () => ({ type: "titre", texte: "Nouveau titre", niveau: 2 }) },
  texte: { label: "Texte", icone: Type, neuf: () => ({ type: "texte", texte: "", html: "Votre texte…" }) },
  image: { label: "Image", icone: ImageIcon, neuf: () => ({ type: "image", src: "", legende: "" }) },
  galerie: { label: "Galerie", icone: Images, neuf: () => ({ type: "galerie", photos: [], colonnes: 3 }) },
  bouton: {
    label: "Bouton",
    icone: MousePointerClick,
    neuf: () => ({ type: "bouton", texte: "En savoir plus", lien: "/", fond: "#607d8b" }),
  },
  agenda: {
    label: "Agenda",
    icone: CalendarDays,
    neuf: () => ({ type: "agenda", lignes: [{ date: "Samedi 5 septembre", texte: "Forum à Longvilliers" }] }),
  },
  separateur: { label: "Séparateur", icone: Minus, neuf: () => ({ type: "separateur" }) },
  espaceur: { label: "Espace", icone: MoveVertical, neuf: () => ({ type: "espaceur", hauteur: 32 }) },
  video: { label: "Vidéo", icone: Video, neuf: () => ({ type: "video", url: "" }) },
  reseaux: {
    label: "Réseaux",
    icone: Share2,
    neuf: () => ({
      type: "reseaux",
      liens: [
        { reseau: "site", url: "https://union-rochefort-longvilliers.fr" },
        { reseau: "facebook", url: "" },
      ],
    }),
  },
  qrcode: {
    label: "QR code",
    icone: QrCode,
    neuf: () => ({ type: "qrcode", url: "https://union-rochefort-longvilliers.fr", legende: "Scannez-moi" }),
  },
}

function colonnes(disposition: Disposition, contenu?: BlocSimple[][]): BlocColonnes {
  const n = disposition.split("-").length
  return {
    type: "colonnes",
    disposition,
    colonnes: contenu ?? Array.from({ length: n }, () => []),
  }
}

export const MISES_EN_PAGE: Entree[] = [
  { label: "2 colonnes", icone: Columns2, neuf: () => colonnes("1-1") },
  { label: "3 colonnes", icone: Columns3, neuf: () => colonnes("1-1-1") },
  { label: "4 colonnes", icone: Columns4, neuf: () => colonnes("1-1-1-1") },
  {
    label: "Photo + texte",
    icone: LayoutPanelLeft,
    neuf: () =>
      colonnes("1-1", [
        [{ type: "image", src: "" }],
        [{ type: "texte", texte: "", html: "Votre texte à côté de la photo…" }],
      ]),
  },
]

export const DISPOSITIONS: { valeur: Disposition; label: string }[] = [
  { valeur: "1-1", label: "2 colonnes égales" },
  { valeur: "1-2", label: "Étroite + large" },
  { valeur: "2-1", label: "Large + étroite" },
  { valeur: "1-1-1", label: "3 colonnes" },
  { valeur: "1-1-1-1", label: "4 colonnes" },
]

export function nomDuBloc(b: Bloc): string {
  if (b.type === "colonnes") return `${b.colonnes.length} colonnes`
  return BLOCS_CONTENU[b.type]?.label ?? b.type
}

// ——— Modèle « Lettre d'information » (inspiré des lettres de l'Union) ———

export function modeleLettre(): Pick<Publication, "titre" | "date" | "blocs" | "theme" | "resume"> {
  const sep: BlocSimple = { type: "separateur" }
  return {
    titre: "Lettre d'information",
    date: "",
    resume: "Les nouvelles de l'Union de Rochefort et Longvilliers",
    theme: {},
    blocs: [
      { type: "image", src: "/media/logo.png", alt: "L'Union Rochefort-Longvilliers", largeur: 45 },
      {
        type: "titre",
        texte: "Lettre d'information — Mois 2026",
        niveau: 1,
        fond: "#a1887f",
        align: "center",
      },
      sep,
      { type: "titre", texte: "Agenda", fond: "#6a3db8" },
      {
        type: "agenda",
        lignes: [
          { date: "Samedi 5 septembre", texte: "Forum à Longvilliers" },
          { date: "Samedi 21 novembre", texte: "AG de l'Union" },
        ],
      },
      sep,
      { type: "titre", texte: "Infos générales", fond: "#d32f2f" },
      { type: "texte", texte: "", html: "Les informations générales de l'association…" },
      sep,
      { type: "titre", texte: "Une activité", fond: "#4caf50" },
      colonnes("1-1", [
        [{ type: "image", src: "" }],
        [{ type: "texte", texte: "", html: "Présentez l'activité, l'animateur, les horaires…" }],
      ]),
      { type: "bouton", texte: "En savoir plus", lien: "/", fond: "#607d8b" },
      sep,
      {
        type: "texte",
        texte: "",
        html: "<b>Bel été à tous !</b><br>Rendez-vous en septembre !",
        style: { align: "center" },
      },
      { type: "qrcode", url: "https://union-rochefort-longvilliers.fr", legende: "Scannez-moi" },
    ],
  }
}

// ——— Modèle « Compte rendu de sortie » ———
// Calqué sur les comptes rendus que les responsables rédigeaient jusqu'ici
// dans un traitement de texte : un titre, un texte d'introduction, puis des
// photos commentées — en pleine largeur ou côte à côte avec leur texte.

export function modeleCompteRendu(
  nomActivite?: string
): Pick<Publication, "titre" | "date" | "blocs" | "theme" | "resume"> {
  const sep: BlocSimple = { type: "separateur" }
  const intitule = nomActivite ? `${nomActivite} — Sortie` : "Compte rendu de sortie"
  return {
    titre: intitule,
    date: "",
    resume: nomActivite ? `${nomActivite} : le compte rendu de notre sortie` : "",
    theme: {},
    blocs: [
      {
        type: "titre",
        texte: intitule,
        niveau: 1,
        fond: "#6d3cc1",
        align: "center",
      },
      {
        type: "texte",
        texte: "",
        html:
          "Où sommes-nous allés, quand, et avec combien de participants ?<br>" +
          "Deux ou trois phrases suffisent pour planter le décor.",
        style: { align: "center" },
      },
      sep,
      { type: "titre", texte: "Le lieu", fond: "#2e8b57" },
      colonnes("1-1", [
        [{ type: "image", src: "", legende: "Une photo, et sa légende" }],
        [
          {
            type: "texte",
            texte: "",
            html: "Racontez ce que vous avez vu. L'histoire du lieu, une anecdote du guide…",
          },
        ],
      ]),
      sep,
      { type: "titre", texte: "En images", fond: "#fda01f" },
      { type: "galerie", photos: [], colonnes: 2, legende: "Quelques photos de la journée" },
      sep,
      {
        type: "texte",
        texte: "",
        html: "<b>Merci à tous les participants.</b><br>Prochaine sortie : à suivre !",
        style: { align: "center" },
      },
    ],
  }
}

// ——— Arborescence : positions et opérations ———

// Un conteneur est soit la lettre elle-même (null), soit une colonne d'une
// section en colonnes.
export type Conteneur = null | { bloc: number; col: number }
export type Position = { conteneur: Conteneur; index: number }

export function memeConteneur(a: Conteneur, b: Conteneur): boolean {
  return a === b || (a !== null && b !== null && a.bloc === b.bloc && a.col === b.col)
}

export function memePosition(a: Position | null, b: Position | null): boolean {
  return !!a && !!b && a.index === b.index && memeConteneur(a.conteneur, b.conteneur)
}

export function liste(blocs: Bloc[], c: Conteneur): Bloc[] {
  if (c === null) return blocs
  const parent = blocs[c.bloc]
  return parent?.type === "colonnes" ? (parent.colonnes[c.col] ?? []) : []
}

function avecListe(blocs: Bloc[], c: Conteneur, nouvelle: Bloc[]): Bloc[] {
  if (c === null) return nouvelle
  return blocs.map((b, i) => {
    if (i !== c.bloc || b.type !== "colonnes") return b
    return {
      ...b,
      colonnes: b.colonnes.map((col, j) => (j === c.col ? (nouvelle as BlocSimple[]) : col)),
    }
  })
}

export function lire(blocs: Bloc[], p: Position | null): Bloc | undefined {
  return p ? liste(blocs, p.conteneur)[p.index] : undefined
}

export function remplacer(blocs: Bloc[], p: Position, bloc: Bloc): Bloc[] {
  const l = liste(blocs, p.conteneur).map((b, i) => (i === p.index ? bloc : b))
  return avecListe(blocs, p.conteneur, l)
}

// Insère un bloc ; renvoie null si l'opération est interdite (une section en
// colonnes ne peut pas être placée dans une colonne).
export function inserer(blocs: Bloc[], p: Position, bloc: Bloc): Bloc[] | null {
  if (p.conteneur !== null && bloc.type === "colonnes") return null
  const l = [...liste(blocs, p.conteneur)]
  l.splice(Math.min(p.index, l.length), 0, bloc)
  return avecListe(blocs, p.conteneur, l)
}

export function retirer(blocs: Bloc[], p: Position): Bloc[] {
  const l = liste(blocs, p.conteneur).filter((_, i) => i !== p.index)
  return avecListe(blocs, p.conteneur, l)
}

export function dupliquer(blocs: Bloc[], p: Position): { blocs: Bloc[]; position: Position } | null {
  const b = lire(blocs, p)
  if (!b) return null
  const cible = { conteneur: p.conteneur, index: p.index + 1 }
  const r = inserer(blocs, cible, structuredClone(b))
  return r ? { blocs: r, position: cible } : null
}

// Déplace un bloc de `de` vers l'emplacement `vers` (index d'insertion
// exprimé AVANT le retrait du bloc). Renvoie la nouvelle position du bloc.
export function deplacer(
  blocs: Bloc[],
  de: Position,
  vers: Position
): { blocs: Bloc[]; position: Position } | null {
  const bloc = lire(blocs, de)
  if (!bloc) return null
  if (vers.conteneur !== null && bloc.type === "colonnes") return null
  const cible: Position = { conteneur: vers.conteneur ? { ...vers.conteneur } : null, index: vers.index }
  if (memeConteneur(de.conteneur, vers.conteneur)) {
    if (de.index < vers.index) cible.index -= 1
    if (cible.index === de.index) return null // aucun changement
  } else if (de.conteneur === null && cible.conteneur && cible.conteneur.bloc > de.index) {
    // Le bloc retiré était avant la section de destination : elle remonte d'un cran
    cible.conteneur.bloc -= 1
  }
  const sans = retirer(blocs, de)
  const r = inserer(sans, cible, bloc)
  return r ? { blocs: r, position: cible } : null
}

// Changement du nombre de colonnes : les blocs des colonnes supprimées sont
// regroupés dans la dernière colonne conservée (rien n'est perdu).
export function changerDisposition(bloc: BlocColonnes, disposition: Disposition): BlocColonnes {
  const n = disposition.split("-").length
  const cols = bloc.colonnes.slice(0, n).map((c) => [...c])
  while (cols.length < n) cols.push([])
  for (const extra of bloc.colonnes.slice(n)) cols[n - 1].push(...extra)
  return { ...bloc, disposition, colonnes: cols }
}
