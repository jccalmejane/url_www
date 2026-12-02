// Données éditoriales du site (navigation, activités, galerie),
// reprises du prototype union-rl-vite-tailwind.
// Les fiches détaillées des activités vivent dans ./activities.ts ;
// ici on ne fait que les regrouper par thème.
import {
  Palette,
  Dumbbell,
  BookOpen,
  Dices,
  Music,
  type LucideIcon,
} from "lucide-react"
import { activitesActives, type ActivityInfo } from "./activities"

// Les liens commencent par "/" pour fonctionner aussi depuis
// les pages d'activités (/activites/…), pas seulement depuis l'accueil.
export const nav = [
  { label: "Accueil", href: "/#top" },
  { label: "L’Union", href: "/#union" },
  { label: "Activités", href: "/#activites" },
  { label: "Actualités", href: "/#events" },
  { label: "Galerie", href: "/#galerie" },
  { label: "Vie de l’asso", href: "/vie-de-lasso" },
  { label: "Lettres d’info", href: "/lettres-dinformation" },
  { label: "Contact", href: "/#contact" },
]

export type ActivityTheme = {
  name: string
  icon: LucideIcon
  items: ActivityInfo[]
}

// Les 5 catégories du bulletin « Le Trait d'Union ». Chaque activité
// (data/content/activities.json) porte un champ `categorie` qui la range
// dans l'une d'elles — l'interface d'administration propose cette liste.
export const CATEGORIES: { name: string; icon: LucideIcon }[] = [
  { name: "Activités culturelles", icon: BookOpen },
  { name: "Activités artistiques et manuelles", icon: Palette },
  { name: "Activités ludiques", icon: Dices },
  { name: "Activités sportives et de bien-être", icon: Dumbbell },
  { name: "Activités musicales", icon: Music },
]

export const themes: ActivityTheme[] = CATEGORIES.map((c) => ({
  ...c,
  items: activitesActives.filter((a) => a.categorie === c.name),
})).filter((t) => t.items.length > 0)

// La galerie photos vit désormais dans ./gallery.ts (généré depuis les
// lettres d'information, sélection validée par JC).
