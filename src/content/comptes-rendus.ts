// Comptes rendus de visites par activité, récupérés de l'ancien site.
// Données dans data/content/comptes-rendus.json ; fichiers PDF dans
// public/documents/<activité>/<saison>/.
import data from "../../data/content/comptes-rendus.json"

export type CompteRendu = {
  date: string // ex. "25 Sept" (date de la sortie, telle que sur l'ancien site)
  titre: string
  fichier: string // chemin du PDF sous /public
  vignette?: string // première photo du compte rendu (public/media/comptes-rendus/)
}

export type SaisonComptesRendus = {
  saison: string // ex. "2025-2026"
  documents: CompteRendu[]
}

export type ComptesRendusActivite = {
  // Adresse du dossier SharePoint (ou autre hébergeur) qui contient les PDF.
  // Renseignée → tous les liens pointent vers cet hébergeur ; vide → les
  // fichiers sont servis par le site (public/documents/culture-decouvertes).
  base?: string
  calendrier?: string // PDF « calendrier historique » global (facultatif)
  saisons: SaisonComptesRendus[] // de la plus récente à la plus ancienne
}

const PREFIXE_LOCAL = "/documents/culture-decouvertes/"

// Applique l'hébergeur externe aux chemins des documents, le cas échéant.
function resoudre(activite: ComptesRendusActivite): ComptesRendusActivite {
  const base = activite.base?.replace(/\/+$/, "")
  if (!base) return activite
  const lien = (f: string) =>
    f.startsWith(PREFIXE_LOCAL) ? `${base}/${f.slice(PREFIXE_LOCAL.length)}` : f
  return {
    ...activite,
    calendrier: activite.calendrier ? lien(activite.calendrier) : undefined,
    saisons: activite.saisons.map((s) => ({
      ...s,
      documents: s.documents.map((d) => ({ ...d, fichier: lien(d.fichier) })),
    })),
  }
}

export const comptesRendus: Record<string, ComptesRendusActivite> =
  Object.fromEntries(
    Object.entries(data as Record<string, ComptesRendusActivite>).map(([k, v]) => [
      k,
      resoudre(v),
    ])
  )
