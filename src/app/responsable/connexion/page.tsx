// Ancienne adresse : la connexion est commune à tous les niveaux d'accès
// (super-administrateur, administrateur de contenu, responsable d'activité).
import { redirect } from "next/navigation"

export default function ConnexionResponsablePage() {
  redirect("/admin/connexion")
}
