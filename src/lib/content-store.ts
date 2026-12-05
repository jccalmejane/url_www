// Lecture/écriture des contenus modifiables par l'administration.
//
// Deux magasins, choisis par la seule configuration :
//
//   • SP_SITE défini  → SharePoint, via Microsoft Graph (voir graph.ts).
//     C'est le mode de production : le disque de Vercel est en lecture seule,
//     et SharePoint versionne chaque écriture, donc une modification
//     malheureuse reste récupérable.
//
//   • SP_SITE absent  → disque local (développement, ou serveur classique).
//
// L'arborescence distante reproduit celle du dépôt (data/content/… et
// public/…), afin qu'un humain qui ouvre la bibliothèque SharePoint s'y
// retrouve. Les appelants ne voient aucune différence entre les deux modes.
import fs from "node:fs/promises"
import path from "node:path"
import {
  ecrireFichier,
  lireFichier,
  sharepointConfigure,
} from "./graph"

const RACINE = process.cwd()
const CONTENU = path.join(RACINE, "data", "content")
const PUBLIC = path.join(RACINE, "public")

// Préfixes distants, alignés sur les chemins du dépôt.
const DISTANT_CONTENU = "data/content"
const DISTANT_PUBLIC = "public"

// Refuse tout chemin qui tenterait de sortir du dossier public, que le
// magasin soit local ou distant.
function verifierCheminPublic(relatif: string): string {
  const propre = relatif.replace(/\\/g, "/").replace(/^\/+/, "")
  if (propre.split("/").some((s) => s === "..")) {
    throw new Error("Chemin de fichier invalide")
  }
  return propre
}

const TYPES_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
  ico: "image/x-icon",
  pdf: "application/pdf",
  // Deux comptes rendus de Culture et Découvertes sont des diaporamas de
  // photos et non des PDF : sans ce type, le navigateur les téléchargerait
  // comme un fichier inconnu.
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  json: "application/json",
  txt: "text/plain; charset=utf-8",
  mp4: "video/mp4",
  webm: "video/webm",
}

function typeMime(relatif: string): string {
  const ext = relatif.toLowerCase().split(".").pop() ?? ""
  return TYPES_MIME[ext] ?? "application/octet-stream"
}

// ─── Cache mémoire des JSON de contenu ──────────────────────────────────
//
// SharePoint refuse les téléchargements trop rapprochés en coupant la
// connexion (ECONNRESET). Les pages publiques se régénèrent au plus une fois
// par minute, ce qui suffit en production ; mais l'administration, les API et
// le mode développement relisent à chaque requête. Un cache de portée module,
// à durée courte, absorbe ces rafales. Il est vidé dès qu'on écrit, pour que
// l'administration ne montre jamais une version périmée.
//
// Sur Vercel, chaque instance a le sien : rien à invalider à distance.
const DUREE_CACHE = 30_000 // ms
// Après un échec de lecture, on s'abstient de réessayer pendant ce délai :
// la version servie est l'ancienne, mais la page répond.
const REPLI_CACHE = 10_000 // ms

type Entree = { valeur: unknown; expire: number }
const cacheJson = new Map<string, Entree>()
// Lectures en cours, pour que dix appels simultanés ne fassent qu'une lecture.
const enCours = new Map<string, Promise<unknown>>()

/** Vide le cache d'un fichier (ou de tout le cache si `nom` est omis). */
export function oublierJson(nom?: string): void {
  if (nom === undefined) cacheJson.clear()
  else cacheJson.delete(nom)
}

async function lireJsonSansCache<T>(nom: string): Promise<T> {
  const brut = sharepointConfigure()
    ? (await lireFichier(`${DISTANT_CONTENU}/${nom}`)).toString("utf8")
    : await fs.readFile(path.join(CONTENU, nom), "utf8")
  return JSON.parse(brut) as T
}

export async function lireJson<T>(nom: string): Promise<T> {
  const connu = cacheJson.get(nom)
  if (connu && Date.now() < connu.expire) return connu.valeur as T

  const dejaDemande = enCours.get(nom)
  if (dejaDemande) return dejaDemande as Promise<T>

  const lecture = lireJsonSansCache<T>(nom)
    .then((valeur) => {
      cacheJson.set(nom, { valeur, expire: Date.now() + DUREE_CACHE })
      return valeur
    })
    .catch(async (erreur) => {
      // SharePoint est indisponible ou a coupé la connexion. Une page
      // publique ne doit pas tomber pour autant : on sert la dernière
      // version connue, et à défaut la copie livrée avec le site.
      if (connu) {
        console.warn(
          `[contenu] ${nom} : rafraîchissement impossible, version précédente servie. ${erreur}`
        )
        // Nouvelle tentative dans quelques secondes, pas à la requête suivante.
        cacheJson.set(nom, { valeur: connu.valeur, expire: Date.now() + REPLI_CACHE })
        return connu.valeur as T
      }

      const repli = await lireRepliLocal<T>(nom)
      if (repli !== null) {
        console.warn(
          `[contenu] ${nom} : SharePoint illisible, copie du dépôt servie. ${erreur}`
        )
        cacheJson.set(nom, { valeur: repli, expire: Date.now() + REPLI_CACHE })
        return repli
      }

      throw erreur
    })
    .finally(() => {
      enCours.delete(nom)
    })

  enCours.set(nom, lecture)
  return lecture
}

// Copie du fichier livrée avec le site (data/content/ du dépôt). Elle sert de
// filet au tout premier démarrage, avant que SharePoint ait répondu une fois.
async function lireRepliLocal<T>(nom: string): Promise<T | null> {
  if (!sharepointConfigure()) return null
  try {
    return JSON.parse(await fs.readFile(path.join(CONTENU, nom), "utf8")) as T
  } catch {
    return null
  }
}

export async function ecrireJson(nom: string, data: unknown): Promise<void> {
  const contenu = JSON.stringify(data, null, 2) + "\n"
  oublierJson(nom)

  if (sharepointConfigure()) {
    await ecrireFichier(
      `${DISTANT_CONTENU}/${nom}`,
      Buffer.from(contenu, "utf8"),
      "application/json"
    )
    // Le contenu écrit est connu : inutile de le relire à SharePoint.
    cacheJson.set(nom, { valeur: data, expire: Date.now() + DUREE_CACHE })
    return
  }

  // En local : écriture dans un fichier temporaire puis renommage, pour
  // qu'une lecture simultanée ne tombe jamais sur un JSON tronqué.
  const cible = path.join(CONTENU, nom)
  const tmp = cible + ".tmp"
  await fs.writeFile(tmp, contenu, "utf8")
  await fs.rename(tmp, cible)
  cacheJson.set(nom, { valeur: data, expire: Date.now() + DUREE_CACHE })
}

// Enregistre un fichier téléversé sous public/. `relatif` est validé pour
// rester dans public (pas de retour en arrière dans l'arborescence).
export async function enregistrerFichierPublic(
  relatif: string,
  contenu: Buffer
): Promise<void> {
  const propre = verifierCheminPublic(relatif)

  if (sharepointConfigure()) {
    await ecrireFichier(`${DISTANT_PUBLIC}/${propre}`, contenu, typeMime(propre))
    return
  }

  const cible = path.normalize(path.join(PUBLIC, propre))
  if (!cible.startsWith(PUBLIC)) throw new Error("Chemin de fichier invalide")
  await fs.mkdir(path.dirname(cible), { recursive: true })
  await fs.writeFile(cible, contenu)
}

// Relit un fichier de public/. En mode SharePoint les médias ne sont plus
// servis directement par l'hébergeur : c'est la route-relais /api/media qui
// s'appuie sur cette fonction. Renvoie aussi le type MIME à annoncer.
export async function lireFichierPublic(
  relatif: string
): Promise<{ contenu: Buffer; type: string }> {
  const propre = verifierCheminPublic(relatif)

  if (sharepointConfigure()) {
    return { contenu: await lireFichier(`${DISTANT_PUBLIC}/${propre}`), type: typeMime(propre) }
  }

  const cible = path.normalize(path.join(PUBLIC, propre))
  if (!cible.startsWith(PUBLIC)) throw new Error("Chemin de fichier invalide")
  return { contenu: await fs.readFile(cible), type: typeMime(propre) }
}

// "Théâtre ados !" -> "theatre-ados"
export function slugifier(texte: string): string {
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}
