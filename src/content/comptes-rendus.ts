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
  calendrier?: string // PDF « calendrier historique » global (facultatif)
  saisons: SaisonComptesRendus[] // de la plus récente à la plus ancienne
}

export const comptesRendus: Record<string, ComptesRendusActivite> = data
