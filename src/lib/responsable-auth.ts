// Espace responsable d'activité, branché sur les droits d'accès à 3 niveaux
// (voir ./acces.ts) : un responsable gère ses activités, un administrateur
// de contenu ou un super-administrateur peut gérer toutes les activités.
import { autorise, peutGererActivite } from "./acces"

// Pour les routes d'API : true si la personne connectée peut gérer l'activité.
export async function peutGerer(slug: unknown): Promise<boolean> {
  if (typeof slug !== "string" || !slug) return false
  const session = await autorise("responsable")
  return !!session && peutGererActivite(session, slug)
}
