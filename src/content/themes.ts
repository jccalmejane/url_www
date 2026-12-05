// Regroupement des activités actives par thème (les 5 catégories du bulletin).
//
// Ce module lit le contenu à l'exécution : il ne doit être importé que par du
// code serveur. Le composant client qui affiche les onglets reçoit le résultat
// en propriété, et retrouve lui-même l'icône de chaque thème dans CATEGORIES
// (une icône est un composant React : cela ne traverse pas la frontière
// serveur → client).
import { cache } from "react"
import { lireActivitesActives, type ActivityInfo } from "./activities"
import { CATEGORIES } from "./site-data"

export type ThemeActivites = {
  name: string
  items: ActivityInfo[]
}

export const lireThemes = cache(async (): Promise<ThemeActivites[]> => {
  const actives = await lireActivitesActives()
  return CATEGORIES.map((c) => ({
    name: c.name,
    items: actives.filter((a) => a.categorie === c.name),
  })).filter((t) => t.items.length > 0)
})
