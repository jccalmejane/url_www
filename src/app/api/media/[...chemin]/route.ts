// Route-relais pour les médias et documents.
//
// En développement (SP_SITE absent), les fichiers de public/ sont servis
// directement par Next et cette route ne sert à rien.
//
// En production, le disque de l'hébergeur est en lecture seule : une photo ou
// un PDF ajouté depuis l'administration vit dans SharePoint, pas dans public/.
// Les réécritures de next.config.ts envoient ici toute demande de /media/… ou
// /documents/… — et comme Next consulte le dossier public AVANT d'appliquer
// les réécritures, les fichiers livrés avec le site continuent d'être servis
// sans détour, à pleine vitesse. Seuls les ajouts récents passent par ici.
import { NextResponse } from "next/server"
import { lireFichierPublic } from "@/lib/content-store"

export async function GET(
  _requete: Request,
  { params }: { params: Promise<{ chemin: string[] }> }
) {
  const { chemin } = await params

  try {
    const { contenu, type } = await lireFichierPublic(chemin.join("/"))
    return new NextResponse(new Uint8Array(contenu), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(contenu.length),
        // Un SVG est un document : ouvert directement par son adresse, le
        // script qu'il contiendrait s'exécuterait sur le domaine du site. Les
        // fichiers servis ici viennent de la bibliothèque SharePoint, dont
        // l'accès est plus large que les deux super-administrateurs — on ne
        // peut donc pas supposer leur innocuité. `sandbox` sans valeur retire
        // tout : scripts, formulaires, navigation. Affiché dans une balise
        // <img>, le SVG reste parfaitement rendu.
        ...(type === "image/svg+xml"
          ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" }
          : {}),
        // Un média n'est jamais modifié sur place : l'administration
        // enregistre sous un nouveau nom. On laisse donc le cache de
        // l'hébergeur le garder longtemps.
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    })
  } catch (erreur) {
    // Distinguer « ce fichier n'existe pas » (404, normal) d'une panne de
    // lecture (502) : sans quoi une indisponibilité de SharePoint se lirait
    // comme un fichier manquant, et serait mise en cache comme telle.
    const introuvable = (erreur as { code?: string })?.code === "ENOENT"
    if (!introuvable) {
      console.error(`[media] ${chemin.join("/")} : ${erreur}`)
    }
    return new NextResponse(
      introuvable ? "Fichier introuvable" : "Fichier momentanément indisponible",
      {
        status: introuvable ? 404 : 502,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      }
    )
  }
}
