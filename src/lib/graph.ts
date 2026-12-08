// Accès à une bibliothèque de documents SharePoint via Microsoft Graph,
// en jeton applicatif (client credentials). Sert de magasin de contenu à
// l'administration quand SP_SITE est configuré — voir content-store.ts.
//
// Pourquoi un jeton applicatif et non celui de l'utilisateur connecté :
// certaines écritures ont lieu hors session (revalidation, tâches), et on ne
// veut pas que le contenu du site dépende des droits SharePoint individuels
// de l'administrateur qui se trouve être connecté.
//
// Configuration attendue (.env.local en local, variables d'environnement
// sur Vercel) :
//   MS_TENANT_ID      déjà utilisé par la connexion Microsoft
//   MS_CLIENT_ID      idem
//   MS_CLIENT_SECRET  idem
//   SP_SITE           ex. "union.sharepoint.com:/sites/SiteWeb"
//                     (hôte, deux-points, puis chemin du site)
//   SP_RACINE         optionnel, ex. "SiteWeb" : sous-dossier de la
//                     bibliothèque dans lequel toute l'arborescence est rangée

const GRAPH = "https://graph.microsoft.com/v1.0"

// Graph exige des tranches multiples de 320 Kio pour les téléversements
// en session ; 5 × 320 Kio = 1,6 Mo par requête.
const TRANCHE = 5 * 320 * 1024

// Au-delà de 4 Mo, Graph refuse le PUT simple : on passe en session.
const LIMITE_PUT = 4 * 1024 * 1024

// Nombre d'essais par tranche avant d'abandonner.
const ESSAIS_TRANCHE = 3

// Les lectures passent par une adresse de téléchargement SharePoint qui
// ferme parfois la connexion sans raison (ECONNRESET), par salves de une à
// deux secondes. On réessaie donc largement, avec une attente croissante :
// une lecture n'a lieu qu'une fois par minute et par page (revalidation),
// le coût est négligeable face à une page en erreur.
// Les premiers essais sont enchaînés SANS attente, volontairement : la
// coupure se produit pendant l'établissement de la connexion HTTP/2, et une
// requête lancée aussitôt derrière réutilise la connexion en cours
// d'ouverture et aboutit. Temporiser laisse au contraire la connexion
// retomber, et l'essai suivant échoue de la même façon. Les dernières
// attentes couvrent le cas d'une vraie indisponibilité.
const ATTENTES_LECTURE = [0, 0, 0, 250, 1000, 3000] // ms, entre deux essais
const ESSAIS_LECTURE = ATTENTES_LECTURE.length + 1

// File d'attente des lectures.
//
// Constaté à l'usage : lorsque plusieurs téléchargements partent en même
// temps vers le même site, SharePoint en ferme un (ECONNRESET), alors que
// les mêmes lectures enchaînées une par une passent toutes. Une page qui lit
// trois fichiers avec Promise.all échouait donc une fois sur deux. On
// sérialise : trois lectures coûtent environ une seconde, et `cache()`
// (dans src/content/*.ts) garantit qu'un même fichier n'est lu qu'une fois
// par rendu.
let fileLecture: Promise<unknown> = Promise.resolve()

function enFile<T>(travail: () => Promise<T>): Promise<T> {
  const resultat = fileLecture.then(travail, travail)
  // La file ne doit pas être rompue par un échec.
  fileLecture = resultat.then(
    () => undefined,
    () => undefined
  )
  return resultat
}

type Jeton = { valeur: string; expire: number }

// Caches de portée module : sur Vercel chaque instance a les siens, ce qui
// est exactement le comportement voulu (pas d'état partagé à invalider).
let jetonCache: Jeton | null = null
let driveCache: string | null = null

/** Le magasin SharePoint est-il configuré ? Sinon : disque local. */
export function sharepointConfigure(): boolean {
  return Boolean(process.env.SP_SITE?.trim())
}

function config() {
  const tenant = process.env.MS_TENANT_ID?.trim()
  const clientId = process.env.MS_CLIENT_ID?.trim()
  const secret = process.env.MS_CLIENT_SECRET?.trim()
  const site = process.env.SP_SITE?.trim()

  const manquant = [
    !tenant && "MS_TENANT_ID",
    !clientId && "MS_CLIENT_ID",
    !secret && "MS_CLIENT_SECRET",
    !site && "SP_SITE",
  ].filter(Boolean)

  if (manquant.length > 0) {
    throw new Error(
      `Stockage SharePoint incomplet : ${manquant.join(", ")} non renseigné(s).`
    )
  }
  return { tenant: tenant!, clientId: clientId!, secret: secret!, site: site! }
}

/** Jeton applicatif, mis en cache jusqu'à une minute avant son expiration. */
async function jetonApplicatif(): Promise<string> {
  if (jetonCache && Date.now() < jetonCache.expire) return jetonCache.valeur

  const { tenant, clientId, secret } = config()
  const res = await requete(
    `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: secret,
        grant_type: "client_credentials",
        scope: "https://graph.microsoft.com/.default",
      }),
      cache: "no-store",
    }
  )

  if (!res.ok) {
    // Le corps de la réponse contient le code d'erreur Microsoft (AADSTS…),
    // très utile au diagnostic, mais jamais le secret : on peut le relayer.
    const detail = (await res.text()).slice(0, 400)
    throw new Error(
      `Jeton SharePoint refusé (${res.status}). Vérifiez MS_CLIENT_SECRET ` +
        `(expire-t-il ?) et le consentement administrateur. Détail : ${detail}`
    )
  }

  const data = (await res.json()) as { access_token: string; expires_in: number }
  jetonCache = {
    valeur: data.access_token,
    expire: Date.now() + (data.expires_in - 60) * 1000,
  }
  return jetonCache.valeur
}

/**
 * Client HTTP dédié à Microsoft Graph et SharePoint.
 *
 * Pourquoi ne pas se contenter du `fetch` global : Next le remplace par le
 * sien, qui partage un pool de connexions réglé pour ses propres besoins.
 * Résultat mesuré : la même lecture réussit 10 fois sur 10 dans un script
 * Node ordinaire et échoue en ECONNRESET dans l'application. Avec notre
 * propre connexion — HTTP/2 autorisé, connexions gardées ouvertes — les
 * lectures redeviennent fiables.
 *
 * Le repli sur le `fetch` global est là au cas où undici ne serait pas
 * disponible : l'application fonctionne alors, simplement moins sûrement.
 */
let client: ((url: string, init?: RequestInit) => Promise<Response>) | null = null

async function requete(url: string, init: RequestInit = {}): Promise<Response> {
  if (!client) {
    try {
      const undici = await import("undici")
      const connexion = new undici.Agent({
        allowH2: true,
        keepAliveTimeout: 60_000,
        keepAliveMaxTimeout: 600_000,
        connections: 8,
      })
      client = (u, i) =>
        undici.fetch(u, { ...i, dispatcher: connexion } as never) as unknown as Promise<Response>
    } catch {
      client = (u, i) => fetch(u, i)
    }
  }
  return client(url, init)
}

async function appeler(chemin: string, init: RequestInit = {}): Promise<Response> {
  const jeton = await jetonApplicatif()
  const url = chemin.startsWith("http") ? chemin : `${GRAPH}${chemin}`
  return requete(url, {
    ...init,
    headers: { ...(init.headers ?? {}), Authorization: `Bearer ${jeton}` },
    cache: "no-store",
  })
}

/**
 * Identifiant de la bibliothèque de documents par défaut du site.
 * SP_SITE accepte deux formes :
 *   • "hote.sharepoint.com:/sites/NomDuSite" (lisible, recommandée)
 *   • un identifiant de site Graph déjà résolu (trois parties séparées par ,)
 */
async function driveId(): Promise<string> {
  if (driveCache) return driveCache

  const { site } = config()
  // La forme chemin exige un deux-points de fermeture avant /drive.
  const cible = site.includes(":") ? `/sites/${site}:/drive` : `/sites/${site}/drive`

  const res = await appeler(cible)
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 400)
    throw new Error(
      `Bibliothèque SharePoint introuvable pour SP_SITE="${site}" (${res.status}). ` +
        `Vérifiez l'adresse du site et que la permission Sites.Selected a bien ` +
        `été accordée sur CE site. Détail : ${detail}`
    )
  }

  const data = (await res.json()) as { id: string }
  driveCache = data.id
  return driveCache
}

/** Range tout sous SP_RACINE si elle est définie, et encode chaque segment. */
function cheminDistant(relatif: string): string {
  const racine = process.env.SP_RACINE?.trim().replace(/^\/+|\/+$/g, "")
  const complet = racine ? `${racine}/${relatif}` : relatif
  return complet
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/")
}

/** Erreur portant `code: "ENOENT"`, pour se comporter comme `fs`. */
function absent(relatif: string): Error {
  return Object.assign(new Error(`Fichier absent dans SharePoint : ${relatif}`), {
    code: "ENOENT",
  })
}

/**
 * Lit un fichier de la bibliothèque. Lève une erreur ENOENT s'il n'existe pas.
 *
 * Graph ne renvoie pas le contenu directement : il redirige vers une adresse
 * de téléchargement SharePoint déjà authentifiée. On laisse `fetch` suivre
 * cette redirection : la spécification impose de retirer l'en-tête
 * Authorization lorsqu'une redirection change d'origine, ce qui est
 * exactement ce que SharePoint exige sur cette adresse.
 *
 * Mesuré sur ce site (scripts/sonder-telechargement.mjs) :
 *   • redirection suivie par fetch ........ 0 échec sur 10
 *   • redirection suivie à la main ........ 1 échec sur 10
 *   • node:https (HTTP/1.1, agent: false) . 9 à 10 échecs sur 10
 * Les échecs sont des ECONNRESET à l'ouverture de connexion ; une connexion
 * déjà établie et réutilisée ne pose aucun problème. D'où ce choix, et la
 * reprise ci-dessous dont les premiers essais sont enchaînés sans attente.
 */
export async function lireFichier(relatif: string): Promise<Buffer> {
  let derniere: unknown = null

  for (let essai = 1; essai <= ESSAIS_LECTURE; essai++) {
    try {
      return await enFile(() => lireUneFois(relatif))
    } catch (e) {
      // Fichier réellement absent : inutile de réessayer.
      if ((e as { code?: string })?.code === "ENOENT") throw e
      derniere = e
      if (essai < ESSAIS_LECTURE) {
        const attente = ATTENTES_LECTURE[essai - 1] ?? 3000
        if (attente > 0) await new Promise((r) => setTimeout(r, attente))
      }
    }
  }

  const etape = (derniere as { etape?: string })?.etape ?? "?"
  const code =
    (derniere as { cause?: { cause?: { code?: string }; code?: string } })?.cause
      ?.cause?.code ??
    (derniere as { cause?: { code?: string } })?.cause?.code ??
    (derniere instanceof Error ? derniere.message : String(derniere))
  throw new Error(
    `Lecture SharePoint impossible pour ${relatif} après ${ESSAIS_LECTURE} essais ` +
      `(étape : ${etape}, ${code}).`,
    { cause: derniere }
  )
}

// ⚠️ NE PAS « corriger » en suivant la redirection à la main, ni en passant
// par @microsoft.graph.downloadUrl. Graph répond ici par une redirection vers
// l'hôte de téléchargement de SharePoint, et la spécification impose de retirer
// l'en-tête Authorization quand une redirection change d'origine — ce qui est
// exactement ce que cette adresse exige. Mesuré (SPECIFICATIONS.md § 8.3) :
// redirection suivie par `fetch`, 0 échec sur 10 ; suivie à la main, 1 sur 10.
//
// Les `ECONNRESET` observés viennent de l'OUVERTURE de connexion vers l'hôte,
// pas de l'authentification : ils sont traités par le client dédié `requete()`
// et par la reprise sans attente de `lireFichier`.
async function lireUneFois(relatif: string): Promise<Buffer> {
  const id = await driveId()

  let res: Response
  try {
    // redirect par défaut : "follow".
    res = await appeler(`/drives/${id}/root:/${cheminDistant(relatif)}:/content`)
  } catch (e) {
    throw Object.assign(new Error(`Lecture coupée pour ${relatif}`, { cause: e }), {
      etape: "telechargement",
    })
  }

  if (res.status === 404) throw absent(relatif)
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 400)
    throw new Error(`Lecture SharePoint refusée (${res.status}) pour ${relatif}. ${detail}`)
  }
  return Buffer.from(await res.arrayBuffer())
}

/**
 * Écrit (ou remplace) un fichier. Les dossiers intermédiaires sont créés
 * automatiquement par Graph. Chaque écriture crée une version SharePoint :
 * une modification malheureuse reste donc récupérable.
 */
export async function ecrireFichier(
  relatif: string,
  contenu: Buffer,
  typeMime = "application/octet-stream"
): Promise<void> {
  const id = await driveId()
  const chemin = cheminDistant(relatif)

  if (contenu.length <= LIMITE_PUT) {
    const res = await appeler(`/drives/${id}/root:/${chemin}:/content`, {
      method: "PUT",
      headers: { "Content-Type": typeMime },
      body: new Uint8Array(contenu),
    })
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 400)
      throw new Error(`Écriture SharePoint refusée (${res.status}) pour ${relatif}. ${detail}`)
    }
    return
  }

  // Fichier volumineux : session de téléversement, par tranches.
  const corpsSession = JSON.stringify({
    item: { "@microsoft.graph.conflictBehavior": "replace" },
  })
  const entetesSession = { "Content-Type": "application/json" }

  const ouverture = await appeler(`/drives/${id}/root:/${chemin}:/createUploadSession`, {
    method: "POST",
    headers: entetesSession,
    body: corpsSession,
  })

  let uploadUrl: string
  let temporaire: string | null = null

  if (ouverture.ok) {
    uploadUrl = ((await ouverture.json()) as { uploadUrl: string }).uploadUrl
  } else {
    const detail = (await ouverture.text()).slice(0, 400)
    if (ouverture.status !== 409) {
      throw new Error(
        `Session de téléversement refusée (${ouverture.status}) pour ${relatif}. ${detail}`
      )
    }
    // 409 nameAlreadyExists : une session pendante, laissée par un envoi
    // interrompu, réserve le nom. Graph les garde plusieurs heures et leur
    // URL est perdue : la seule issue est d'envoyer sous un nom temporaire,
    // puis de renommer.
    temporaire = `${chemin}.part-${Date.now()}`
    const secours = await appeler(`/drives/${id}/root:/${temporaire}:/createUploadSession`, {
      method: "POST",
      headers: entetesSession,
      body: corpsSession,
    })
    if (!secours.ok) {
      throw new Error(
        `Session de téléversement refusée (${secours.status}) pour ${relatif}, ` +
          `y compris sous un nom temporaire. ${(await secours.text()).slice(0, 400)}`
      )
    }
    uploadUrl = ((await secours.json()) as { uploadUrl: string }).uploadUrl
  }

  // La dernière tranche renvoie la fiche du fichier créé (avec son id).
  let cree: { id?: string } | null = null

  for (let debut = 0; debut < contenu.length; debut += TRANCHE) {
    const fin = Math.min(debut + TRANCHE, contenu.length)
    const res = await envoyerTranche(
      uploadUrl,
      contenu.subarray(debut, fin),
      debut,
      fin,
      contenu.length,
      relatif
    )
    if (res.status === 200 || res.status === 201) {
      cree = (await res.json()) as { id?: string }
    }
  }

  if (!temporaire) return

  // Renommage vers le nom définitif.
  if (!cree?.id) {
    throw new Error(`Téléversement de ${relatif} : fichier temporaire introuvable.`)
  }
  const item = `/drives/${id}/items/${cree.id}`
  const renommage = await appeler(item, {
    method: "PATCH",
    headers: entetesSession,
    body: JSON.stringify({
      name: relatif.split("/").pop(),
      "@microsoft.graph.conflictBehavior": "replace",
    }),
  })
  if (!renommage.ok) {
    const detail = (await renommage.text()).slice(0, 400)
    // Ne pas laisser traîner le fichier temporaire.
    await appeler(item, { method: "DELETE" }).catch(() => {})
    throw new Error(
      `Renommage refusé (${renommage.status}) pour ${relatif}. ${detail}`
    )
  }
}

/**
 * Envoi d'une tranche, avec reprise : les coupures de connexion
 * (ECONNRESET) et les 5xx passagers sont fréquents sur les gros fichiers.
 *
 * L'URL de session est déjà authentifiée : pas d'en-tête Authorization.
 * Content-Length est un en-tête interdit dans fetch — le fixer à la main
 * fait échouer la requête ; Node le calcule à partir du corps.
 */
async function envoyerTranche(
  uploadUrl: string,
  morceau: Buffer,
  debut: number,
  fin: number,
  total: number,
  relatif: string
): Promise<Response> {
  let derniere: unknown = null

  for (let essai = 1; essai <= ESSAIS_TRANCHE; essai++) {
    try {
      const res = await requete(uploadUrl, {
        method: "PUT",
        headers: { "Content-Range": `bytes ${debut}-${fin - 1}/${total}` },
        body: new Uint8Array(morceau),
        cache: "no-store",
      })
      if (res.ok) return res

      const detail = (await res.text()).slice(0, 400)
      derniere = new Error(
        `Téléversement interrompu pour ${relatif} à l'octet ${debut} (${res.status}). ${detail}`
      )
      // 4xx autre que 429 : inutile d'insister.
      if (res.status >= 400 && res.status < 500 && res.status !== 429) throw derniere
    } catch (e) {
      derniere = e
    }
    if (essai < ESSAIS_TRANCHE) {
      await new Promise((r) => setTimeout(r, 2000 * essai))
    }
  }

  throw derniere instanceof Error
    ? derniere
    : new Error(`Téléversement interrompu pour ${relatif} à l'octet ${debut}.`)
}

/** Supprime un fichier. Ne lève pas d'erreur s'il était déjà absent. */
export async function supprimerFichier(relatif: string): Promise<void> {
  const id = await driveId()
  const res = await appeler(`/drives/${id}/root:/${cheminDistant(relatif)}`, {
    method: "DELETE",
  })
  if (!res.ok && res.status !== 404) {
    const detail = (await res.text()).slice(0, 400)
    throw new Error(`Suppression SharePoint refusée (${res.status}) pour ${relatif}. ${detail}`)
  }
}

/**
 * Vérifie de bout en bout que la configuration fonctionne : jeton, résolution
 * du site, écriture, relecture, suppression. Utilisé par le script
 * scripts/verifier-sharepoint.mjs.
 */
export async function diagnostic(): Promise<string[]> {
  const etapes: string[] = []
  await jetonApplicatif()
  etapes.push("jeton applicatif obtenu")

  const id = await driveId()
  etapes.push(`bibliothèque résolue (${id.slice(0, 24)}…)`)

  const temoin = `.diagnostic/essai-${Date.now()}.txt`
  const message = `Essai d'écriture du site Union — ${new Date().toISOString()}\n`
  await ecrireFichier(temoin, Buffer.from(message, "utf8"), "text/plain")
  etapes.push("écriture réussie")

  const relu = (await lireFichier(temoin)).toString("utf8")
  if (relu !== message) throw new Error("Le fichier relu ne correspond pas à ce qui a été écrit.")
  etapes.push("relecture conforme")

  await supprimerFichier(temoin)
  etapes.push("fichier d'essai supprimé")

  return etapes
}
