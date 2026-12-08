// Garde-fou de débit — et ses limites, à lire avant de s'y fier.
//
// ⚠️ Un compteur en mémoire ne garantit PAS « N par heure » à l'échelle du
// site, et ce fichier ne le prétend pas. Sur Vercel le site ne tourne pas
// dans un serveur unique mais dans des instances éphémères, créées et
// détruites au gré du trafic : chacune a sa propre table, et un démarrage à
// froid la remet à zéro. Ce garde-fou arrête un visiteur qui s'emballe ou un
// script maladroit ; il n'arrête pas une attaque répartie.
//
// La seule limite réellement opposable à une facture OpenAI est le plafond
// de dépense du compte (SPECIFICATIONS.md § 3). Le code ne peut pas la poser
// à sa place.
//
// Deux barrières plutôt qu'une, parce que la première seule ne suffit pas :
//
//  1. **par demandeur** — adresse IP pour le public, compte pour
//     l'administration ;
//  2. **par instance, tous demandeurs confondus** — sans elle, il suffit de
//     varier l'adresse à chaque requête pour n'être jamais compté, et une
//     seule instance sert alors un nombre illimité d'appels payants.

const FENETRE_MS = 60 * 60 * 1000

// Au-delà, on purge les entrées périmées : sans cela la table enfle d'une
// entrée par adresse vue, et une suite d'adresses forgées la fait grossir
// jusqu'à épuiser la mémoire de l'instance.
const SEUIL_PURGE = 5000

type Compteur = { compteur: number; depuis: number }

export type Verdict = "ok" | "demandeur" | "instance"

function depasse(c: Compteur, maintenant: number, plafond: number): boolean {
  if (maintenant - c.depuis > FENETRE_MS) {
    c.compteur = 1
    c.depuis = maintenant
    return false
  }
  c.compteur++
  return c.compteur > plafond
}

/**
 * Crée un garde-fou. `parDemandeur` autorise ce nombre d'appels par heure et
 * par demandeur ; `parInstance` plafonne le total d'une instance sur la même
 * heure, toutes origines confondues.
 */
export function creerQuota(parDemandeur: number, parInstance: number) {
  const demandeurs = new Map<string, Compteur>()
  const global: Compteur = { compteur: 0, depuis: Date.now() }

  return function verifier(qui: string): Verdict {
    const maintenant = Date.now()

    if (demandeurs.size > SEUIL_PURGE) {
      for (const [cle, c] of demandeurs) {
        if (maintenant - c.depuis > FENETRE_MS) demandeurs.delete(cle)
      }
    }

    if (depasse(global, maintenant, parInstance)) return "instance"

    let c = demandeurs.get(qui)
    if (!c) {
      c = { compteur: 0, depuis: maintenant }
      demandeurs.set(qui, c)
    }
    if (depasse(c, maintenant, parDemandeur)) return "demandeur"

    return "ok"
  }
}

/**
 * Adresse du demandeur, dans l'ordre de confiance décroissante.
 *
 * `x-vercel-forwarded-for` et `x-real-ip` sont posés par la plateforme, qui
 * écrase ce que le client aurait pu y mettre. `x-forwarded-for` est une liste
 * « client, relais1, relais2… » dont **le premier élément vient du client** :
 * le lire en tête revient à laisser chacun choisir son identité, et donc son
 * quota. On en prend donc le dernier élément, ajouté par le relais le plus
 * proche, à défaut des deux en-têtes de plateforme.
 */
export function adresseDemandeur(entetes: Headers): string {
  const premier = (v: string | null) => v?.split(",")[0]?.trim() || ""
  const dernier = (v: string | null) => v?.split(",").pop()?.trim() || ""
  return (
    premier(entetes.get("x-vercel-forwarded-for")) ||
    entetes.get("x-real-ip")?.trim() ||
    dernier(entetes.get("x-forwarded-for")) ||
    "locale"
  )
}
