// Lecture/écriture des contenus modifiables par l'administration.
//
// ⚠️ IMPORTANT — hébergement : cette implémentation écrit sur le disque local
// (data/content/*.json et public/…). Elle fonctionne en local et sur un
// serveur classique, mais PAS sur Vercel (système de fichiers en lecture
// seule) : au moment de la mise en ligne, il faudra brancher ici un backend
// « commit GitHub » (chaque modification devient un commit qui redéploie le
// site) ou un stockage externe. L'interface d'administration, elle, ne
// changera pas.
import fs from "node:fs/promises"
import path from "node:path"

const RACINE = process.cwd()
const CONTENU = path.join(RACINE, "data", "content")
const PUBLIC = path.join(RACINE, "public")

export async function lireJson<T>(nom: string): Promise<T> {
  const brut = await fs.readFile(path.join(CONTENU, nom), "utf8")
  return JSON.parse(brut) as T
}

export async function ecrireJson(nom: string, data: unknown): Promise<void> {
  const cible = path.join(CONTENU, nom)
  const tmp = cible + ".tmp"
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8")
  await fs.rename(tmp, cible)
}

// Enregistre un fichier téléversé sous public/. `relatif` est validé pour
// rester dans public (pas de retour en arrière dans l'arborescence).
export async function enregistrerFichierPublic(
  relatif: string,
  contenu: Buffer
): Promise<void> {
  const cible = path.normalize(path.join(PUBLIC, relatif))
  if (!cible.startsWith(PUBLIC)) throw new Error("Chemin de fichier invalide")
  await fs.mkdir(path.dirname(cible), { recursive: true })
  await fs.writeFile(cible, contenu)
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
