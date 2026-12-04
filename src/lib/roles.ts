// Les 3 niveaux d'accès (module sans dépendance serveur : utilisable côté
// navigateur). La logique de session est dans ./acces.ts.
export type Role = "super" | "contenu" | "responsable"

export const ROLES: Record<Role, { label: string; pluriel: string; detail: string }> = {
  super: {
    label: "Super-administrateur",
    pluriel: "Super-administrateurs",
    detail: "Tout, y compris les comptes et droits d'accès et la suppression d'activités.",
  },
  contenu: {
    label: "Administrateur de contenu",
    pluriel: "Administrateurs de contenu",
    detail: "Lettres, actualités, fiches d'activités et espaces de toutes les activités.",
  },
  responsable: {
    label: "Responsable d'activité",
    pluriel: "Responsables d'activité",
    detail: "Uniquement l'espace de ses activités : photos & actualités, événements.",
  },
}

export const ORDRE_ROLES: Role[] = ["super", "contenu", "responsable"]
