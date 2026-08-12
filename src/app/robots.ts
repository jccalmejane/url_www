import type { MetadataRoute } from "next"

// ⚠️ VERSION PROVISOIRE : le site est masqué des moteurs de recherche tant
// qu'il n'est pas officiellement lancé sur le domaine de l'association.
// Au lancement, remplacer par : allow: "/", disallow: ["/admin", "/api"].
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  }
}
