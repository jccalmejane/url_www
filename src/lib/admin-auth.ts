// Raccourcis historiques de l'administration, branchés sur les droits
// d'accès à 3 niveaux (voir ./acces.ts).
// « Admin » = administrateur de contenu ou super-administrateur.
import { autorise, exigerRole } from "./acces"

export async function estAdmin(): Promise<boolean> {
  return (await autorise("contenu")) !== null
}

export async function estSuperAdmin(): Promise<boolean> {
  return (await autorise("super")) !== null
}

// À appeler en tête de chaque page /admin : redirige vers la connexion.
export async function exigerAdmin(): Promise<void> {
  await exigerRole("contenu")
}
