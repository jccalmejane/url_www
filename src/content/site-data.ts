// Données éditoriales du site (navigation, activités, galerie),
// reprises du prototype union-rl-vite-tailwind.
// Les fiches détaillées des activités vivent dans ./activities.ts ;
// ici on ne fait que les regrouper par thème.
//
// Ce module reste volontairement SANS lecture de contenu : il est importé par
// des composants client (le menu). Le regroupement des activités par thème,
// qui demande une lecture, vit dans ./themes.ts.
import {
  Palette,
  Dumbbell,
  BookOpen,
  Dices,
  Music,
  type LucideIcon,
} from "lucide-react"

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

// La galerie photos vit désormais dans ./gallery.ts (généré depuis les
// lettres d'information, sélection validée par JC).
