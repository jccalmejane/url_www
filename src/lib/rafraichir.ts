// Rafraîchissement immédiat des pages publiques après une modification faite
// dans l'administration.
//
// Les pages publiques se régénèrent d'elles-mêmes au plus tard au bout de
// `revalidate` secondes (60, cf. les pages concernées). Sans ce coup de pouce,
// un administrateur qui enregistre puis va voir le site verrait encore
// l'ancienne version pendant une minute — et croirait à un échec. On invalide
// donc tout de suite les pages qui dépendent du fichier modifié.
//
// À n'appeler que depuis une route d'API ou une action serveur : Next refuse
// revalidatePath pendant le rendu d'une page.
import { revalidatePath } from "next/cache"

// Fichier de contenu → pages publiques qui l'utilisent.
// Un chemin avec [crochets] désigne la route entière (toutes ses pages).
const PAGES: Record<string, string[]> = {
  "activities.json": ["/", "/activites/[slug]"],
  "events.json": ["/"],
  "newsletters.json": ["/lettres-dinformation"],
  "publications.json": ["/publications", "/publications/[slug]"],
  "comptes-rendus.json": ["/activites/[slug]"],
}

export function rafraichir(fichier: string): void {
  for (const page of PAGES[fichier] ?? []) {
    try {
      revalidatePath(page, page.includes("[") ? "page" : undefined)
    } catch (erreur) {
      // Un échec de rafraîchissement ne doit jamais faire échouer
      // l'enregistrement : la page se régénérera au bout d'une minute.
      // Mais il doit se voir dans les journaux, sans quoi un chemin mal
      // écrit ci-dessus passerait inaperçu.
      console.warn(`[rafraichir] ${page} : ${erreur}`)
    }
  }
}
