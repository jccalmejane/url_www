// Catalogue des gestes que l'assistant d'administration sait proposer.
//
// PRINCIPE, à ne jamais contourner : **l'assistant propose, il n'exécute
// jamais**. Ce module ne contient aucune écriture. Il traduit une phrase en
// français en une PROPOSITION — un récapitulatif lisible et des champs
// pré-remplis — que l'administrateur relit, corrige, puis valide. La validation
// appelle alors les routes d'administration existantes, avec leurs contrôles de
// droits et leurs validations : l'assistant n'ouvre aucun chemin d'écriture
// nouveau.
//
// Deuxième garde-fou, moins visible mais décisif : **le récapitulatif est écrit
// par ce code, jamais par le modèle**. Un modèle qui se trompe, ou à qui le
// contenu du site aurait soufflé une consigne, ne peut pas décrire une chose et
// en faire exécuter une autre : la phrase affichée est construite à partir des
// mêmes valeurs que celles qui partiront.
//
// Ajouter un geste = ajouter une entrée dans INTENTIONS, et rien d'autre : le
// schéma transmis au modèle, les champs du formulaire, le récapitulatif et la
// route appelée en découlent.
import type { ActivityInfo } from "@/content/activities"
import type { UnionEvent } from "@/content/events"
import type { Role } from "./roles"

// ---------- Ce que la route renvoie au navigateur ----------

export type ChampProposition = {
  nom: string
  libelle: string
  valeur: string
  type: "texte" | "zone" | "liste"
  options?: string[]
  obligatoire?: boolean
  aide?: string
}

/** Comment la validation humaine sera exécutée — toujours une route existante. */
export type Execution = {
  methode: "POST" | "PUT" | "PATCH" | "DELETE"
  url: string
  corps: "formulaire" | "json"
  /**
   * Valeurs envoyées telles quelles, que l'interface n'affiche pas. Les types
   * comptent : les routes vérifient `typeof index === "number"`, un « 3 »
   * envoyé en chaîne serait refusé. En formulaire, tout redevient du texte,
   * ce que les routes attendent.
   */
  fixes: Record<string, string | number | boolean>
}

export type Proposition = {
  intention: string
  titre: string
  /** Phrase en français, construite ici — jamais reprise du modèle. */
  recapitulatif: string
  avertissements: string[]
  champs: ChampProposition[]
  /** Absente quand il n'y a rien à exécuter (explication, navigation). */
  execution?: Execution
  /** Page à ouvrir : navigation, ou endroit où finir le travail à la main. */
  lien?: string
  /** Texte libre de l'assistant (explications, demande de précision). */
  message?: string
}

export type Echec = { erreur: string; lien?: string }

export type Donnees = {
  activites: ActivityInfo[]
  actualites: UnionEvent[]
  categories: string[]
  /**
   * Événements portés par les activités elles-mêmes. Certains remontent sur
   * l'accueil (règle « Culture et Découvertes »), si bien qu'un administrateur
   * les voit à côté des actualités — alors qu'ils ne se modifient pas au même
   * endroit. Sans cette liste, l'assistant répondrait « je ne trouve pas » sur
   * un événement qui est pourtant sous les yeux de la personne.
   */
  evenementsActivites: { slug: string; nom: string; titre: string; date: string }[]
}

type Arguments = Record<string, unknown>

type Intention = {
  nom: string
  /** Rôle minimal exigé pour que le geste soit seulement proposé. */
  role: Role
  /** Description lue par le modèle : elle doit dire quand choisir ce geste. */
  description: string
  parametres: Record<string, { type: string; description: string; enum?: string[] }>
  obligatoires: string[]
  preparer: (args: Arguments, d: Donnees) => Proposition | Echec
}

// ---------- Petits utilitaires ----------

const texte = (v: unknown): string => (typeof v === "string" ? v.trim() : "")

/** Sans accents, en minuscules : pour comparer ce qu'une personne a écrit. */
const aplatir = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()

/**
 * Retrouve une activité à partir de ce que le modèle a produit : un slug, un
 * nom, ou un fragment de nom. Renvoie une erreur explicite plutôt qu'un choix
 * arbitraire quand plusieurs activités correspondent — se tromper d'activité
 * est exactement ce qu'un administrateur ne verrait pas en relisant.
 */
function trouverActivite(
  valeur: string,
  activites: ActivityInfo[]
): ActivityInfo | Echec {
  const v = aplatir(valeur)
  if (!v) return { erreur: "Je n'ai pas compris de quelle activité il s'agit." }

  const exact =
    activites.find((a) => a.slug === valeur) ??
    activites.find((a) => aplatir(a.slug) === v) ??
    activites.find((a) => aplatir(a.name) === v)
  if (exact) return exact

  const partielles = activites.filter(
    (a) => aplatir(a.name).includes(v) || v.includes(aplatir(a.name))
  )
  if (partielles.length === 1) return partielles[0]
  if (partielles.length > 1) {
    return {
      erreur: `« ${valeur} » peut désigner plusieurs activités : ${partielles
        .map((a) => a.name)
        .join(", ")}. Précisez laquelle.`,
      lien: "/admin/activites",
    }
  }
  return {
    erreur: `Je ne trouve pas d'activité qui s'appelle « ${valeur} ».`,
    lien: "/admin/activites",
  }
}

/** Retrouve une actualité par son titre, et surtout sa position dans la liste. */
function trouverActualite(
  valeur: string,
  d: Donnees
): { index: number; actualite: UnionEvent } | Echec {
  const v = aplatir(valeur)
  if (!v) return { erreur: "Je n'ai pas compris quelle actualité supprimer." }

  const correspond = d.actualites
    .map((actualite, index) => ({ actualite, index }))
    .filter(
      ({ actualite }) =>
        aplatir(actualite.title) === v ||
        aplatir(actualite.title).includes(v) ||
        v.includes(aplatir(actualite.title))
    )

  if (correspond.length === 1) return correspond[0]
  if (correspond.length > 1) {
    return {
      erreur: `Plusieurs actualités correspondent à « ${valeur} » : ${correspond
        .map(({ actualite }) => `${actualite.date} ${actualite.title}`)
        .join(" ; ")}. Précisez laquelle.`,
      lien: "/admin/actualites",
    }
  }

  // Peut-être un événement d'activité remonté sur l'accueil : la personne le
  // voit sur le site, il ne se retire pas au même endroit. Le dire vaut
  // infiniment mieux que « je ne trouve pas » sur un titre bien réel.
  const ailleurs = d.evenementsActivites.find(
    (e) => aplatir(e.titre).includes(v) || v.includes(aplatir(e.titre))
  )
  if (ailleurs) {
    return {
      erreur: `« ${ailleurs.titre} » (${ailleurs.date}) n'est pas une actualité de l'agenda : c'est un événement de ${ailleurs.nom}, qui remonte sur l'accueil. Il se retire depuis l'espace de cette activité.`,
      lien: `/responsable?activite=${encodeURIComponent(ailleurs.slug)}`,
    }
  }

  return {
    erreur: `Je ne trouve pas d'actualité qui s'appelle « ${valeur} ».`,
    lien: "/admin/actualites",
  }
}

/**
 * Pages vers lesquelles l'assistant a le droit d'orienter quelqu'un. Liste
 * fermée : un chemin inventé enverrait un bénévole sur une page inexistante,
 * ce qui est exactement le genre de détail qui fait perdre confiance.
 */
export const PAGES: { chemin: string; quoi: string }[] = [
  { chemin: "/admin", quoi: "accueil de l'administration" },
  { chemin: "/admin/actualites", quoi: "ajouter ou retirer un événement de l'agenda" },
  { chemin: "/admin/activites", quoi: "créer, modifier, suspendre une activité" },
  { chemin: "/admin/lettres", quoi: "publier une lettre d'information (PDF et vignette)" },
  { chemin: "/admin/publications", quoi: "composer une publication par blocs" },
  {
    chemin: "/responsable",
    quoi: "espaces des activités : photos, journal et événements d'une activité",
  },
  {
    chemin: "/admin/comptes",
    quoi: "comptes et droits d'accès (super-administrateur seulement)",
  },
]

// ---------- Le catalogue ----------

export const INTENTIONS: Intention[] = [
  {
    nom: "ajouter_actualite",
    role: "contenu",
    description:
      "Ajouter un événement à l'agenda et au bandeau défilant de l'accueil : sortie, spectacle, assemblée générale, forum, repas. À choisir dès que la personne annonce quelque chose qui va avoir lieu à une date donnée.",
    parametres: {
      date: {
        type: "string",
        description:
          "Date telle qu'elle doit s'afficher sur le site, en majuscules et abrégée : « 12 OCT », « SAM 7 FÉV », « 26-27 SEPT ». Ajouter l'année seulement si elle n'est pas la prochaine occurrence à venir.",
      },
      titre: { type: "string", description: "Titre court de l'événement." },
      description: {
        type: "string",
        description: "Une ou deux phrases de présentation. Laisser vide si rien n'est dit.",
      },
      lieu: { type: "string", description: "Lieu, s'il est indiqué." },
      activite: {
        type: "string",
        description:
          "Nom de l'activité organisatrice, si l'événement est rattaché à l'une d'elles. Vide sinon.",
      },
    },
    obligatoires: ["date", "titre"],
    preparer(args, d) {
      const date = texte(args.date)
      const titre = texte(args.titre)
      if (!date || !titre) {
        return { erreur: "Il me manque la date ou le titre de l'événement." }
      }

      let slug = ""
      let nomActivite = ""
      const demandee = texte(args.activite)
      if (demandee) {
        const trouvee = trouverActivite(demandee, d.activites)
        if ("erreur" in trouvee) return trouvee
        slug = trouvee.slug
        nomActivite = trouvee.name
      }

      const lieu = texte(args.lieu)
      const avertissements: string[] = []
      if (!texte(args.description)) {
        avertissements.push(
          "Aucune description : l'événement s'affichera avec son seul titre."
        )
      }
      if (slug && d.activites.find((a) => a.slug === slug)?.suspendue) {
        avertissements.push(
          `L'activité ${nomActivite} est suspendue : elle n'apparaît plus sur l'accueil.`
        )
      }

      return {
        intention: "ajouter_actualite",
        titre: "Ajouter une actualité",
        recapitulatif:
          `Ajouter à l'agenda « ${titre} », le ${date}` +
          (lieu ? `, à ${lieu}` : "") +
          (nomActivite ? `, au titre de ${nomActivite}` : "") +
          ". L'événement apparaîtra sur l'accueil et dans le bandeau défilant.",
        avertissements,
        champs: [
          { nom: "date", libelle: "Date affichée", valeur: date, type: "texte", obligatoire: true, aide: "Telle qu'elle apparaîtra, ex. « 12 OCT »" },
          { nom: "title", libelle: "Titre", valeur: titre, type: "texte", obligatoire: true },
          { nom: "desc", libelle: "Description", valeur: texte(args.description), type: "zone" },
          { nom: "place", libelle: "Lieu", valeur: lieu, type: "texte" },
          {
            nom: "activite",
            libelle: "Activité associée",
            valeur: slug,
            type: "liste",
            options: ["", ...d.activites.map((a) => a.slug)],
            aide: "Facultatif",
          },
        ],
        execution: {
          methode: "POST",
          url: "/api/admin/actualites",
          corps: "formulaire",
          fixes: {},
        },
        lien: "/admin/actualites",
      }
    },
  },

  {
    nom: "supprimer_actualite",
    role: "contenu",
    description:
      "Retirer un événement de l'agenda. À choisir quand la personne demande de supprimer, enlever ou annuler une actualité existante.",
    parametres: {
      titre: {
        type: "string",
        description: "Titre, même approximatif, de l'actualité à retirer.",
      },
    },
    obligatoires: ["titre"],
    preparer(args, d) {
      const trouvee = trouverActualite(texte(args.titre), d)
      if ("erreur" in trouvee) return trouvee
      const { index, actualite } = trouvee
      return {
        intention: "supprimer_actualite",
        titre: "Retirer une actualité",
        recapitulatif: `Retirer de l'agenda « ${actualite.title} » (${actualite.date}${
          actualite.place ? `, ${actualite.place}` : ""
        }).`,
        avertissements: [
          "Cette suppression est définitive : il faudra ressaisir l'actualité pour la rétablir.",
        ],
        champs: [],
        execution: {
          methode: "DELETE",
          url: "/api/admin/actualites",
          corps: "json",
          fixes: { index },
        },
        lien: "/admin/actualites",
      }
    },
  },

  {
    nom: "suspendre_activite",
    role: "contenu",
    description:
      "Suspendre une activité : elle disparaît de l'accueil, des actualités et de l'assistant de recherche, mais sa page reste en ligne avec un bandeau. À choisir quand une activité n'a pas lieu cette saison, faute d'inscrits ou d'animateur.",
    parametres: {
      activite: { type: "string", description: "Nom de l'activité à suspendre." },
    },
    obligatoires: ["activite"],
    preparer(args, d) {
      const trouvee = trouverActivite(texte(args.activite), d.activites)
      if ("erreur" in trouvee) return trouvee
      if (trouvee.suspendue) {
        return {
          erreur: `${trouvee.name} est déjà suspendue.`,
          lien: "/admin/activites",
        }
      }
      return {
        intention: "suspendre_activite",
        titre: "Suspendre une activité",
        recapitulatif: `Suspendre ${trouvee.name}. L'activité disparaîtra de l'accueil et de l'assistant de recherche ; sa page restera en ligne avec un bandeau indiquant qu'elle n'a pas lieu.`,
        avertissements: [
          "Rien n'est supprimé : vous pourrez la réactiver quand vous voudrez.",
        ],
        champs: [],
        execution: {
          methode: "PATCH",
          url: "/api/admin/activites",
          corps: "json",
          fixes: { slug: trouvee.slug, suspendue: true },
        },
        lien: "/admin/activites",
      }
    },
  },

  {
    nom: "reactiver_activite",
    role: "contenu",
    description:
      "Remettre en service une activité suspendue, pour qu'elle réapparaisse sur l'accueil.",
    parametres: {
      activite: { type: "string", description: "Nom de l'activité à réactiver." },
    },
    obligatoires: ["activite"],
    preparer(args, d) {
      const trouvee = trouverActivite(texte(args.activite), d.activites)
      if ("erreur" in trouvee) return trouvee
      if (!trouvee.suspendue) {
        return {
          erreur: `${trouvee.name} n'est pas suspendue : elle est déjà visible sur le site.`,
          lien: "/admin/activites",
        }
      }
      return {
        intention: "reactiver_activite",
        titre: "Réactiver une activité",
        recapitulatif: `Réactiver ${trouvee.name}. L'activité réapparaîtra sur l'accueil, dans les actualités et dans l'assistant de recherche.`,
        avertissements: [],
        champs: [],
        execution: {
          methode: "PATCH",
          url: "/api/admin/activites",
          corps: "json",
          fixes: { slug: trouvee.slug, suspendue: false },
        },
        lien: "/admin/activites",
      }
    },
  },

  {
    nom: "modifier_activite",
    role: "contenu",
    description:
      "Corriger la fiche d'une activité : horaires, lieu, cotisation, contact, animateur, public, note, description. À choisir dès qu'une information pratique change. Ne renseigner QUE les champs que la personne demande de changer ; les autres seront repris tels quels.",
    parametres: {
      activite: { type: "string", description: "Nom de l'activité concernée." },
      horaires: { type: "string", description: "Nouveaux horaires, si demandé." },
      lieu: { type: "string", description: "Nouveau lieu, si demandé." },
      cotisation: { type: "string", description: "Nouvelle cotisation, si demandé." },
      contact: { type: "string", description: "Nouveau contact, si demandé." },
      animateur: { type: "string", description: "Nouvelle animation, si demandé." },
      public: { type: "string", description: "Nouveau public visé, si demandé." },
      note: { type: "string", description: "Nouvelle note, si demandé." },
      description: { type: "string", description: "Nouvelle description, si demandé." },
    },
    obligatoires: ["activite"],
    preparer(args, d) {
      const trouvee = trouverActivite(texte(args.activite), d.activites)
      if ("erreur" in trouvee) return trouvee

      const pratiques = [
        ["public", "Public"],
        ["animateur", "Animation"],
        ["contact", "Contact"],
        ["lieu", "Lieu"],
        ["cotisation", "Cotisation"],
        ["horaires", "Horaires"],
        ["note", "Note"],
      ] as const

      const actuel = trouvee.practical ?? {}
      const modifications: string[] = []

      // La route PUT reconstruit la fiche à partir du formulaire : il faut donc
      // lui renvoyer TOUS les champs, modifiés ou non. On part de l'existant et
      // on ne remplace que ce qui a été demandé.
      const champs: ChampProposition[] = [
        {
          nom: "name",
          libelle: "Nom",
          valeur: trouvee.name,
          type: "texte",
          obligatoire: true,
        },
        {
          nom: "categorie",
          libelle: "Catégorie",
          valeur: trouvee.categorie,
          type: "liste",
          options: d.categories,
          obligatoire: true,
        },
      ]

      const nouvelleDescription = texte(args.description)
      if (nouvelleDescription && nouvelleDescription !== trouvee.description) {
        modifications.push("la description")
      }
      champs.push({
        nom: "description",
        libelle: "Description",
        valeur: nouvelleDescription || trouvee.description,
        type: "zone",
        obligatoire: true,
      })

      for (const [cle, libelle] of pratiques) {
        const avant = actuel[cle] ?? ""
        const demande = texte(args[cle])
        if (demande && demande !== avant) {
          modifications.push(
            avant
              ? `${libelle.toLowerCase()} (« ${avant} » → « ${demande} »)`
              : `${libelle.toLowerCase()} (vide → « ${demande} »)`
          )
        }
        champs.push({
          nom: `practical_${cle}`,
          libelle,
          valeur: demande || avant,
          type: cle === "note" ? "zone" : "texte",
        })
      }

      if (modifications.length === 0) {
        return {
          erreur: `Je n'ai pas compris ce qui change sur la fiche de ${trouvee.name}. Dites par exemple : « les horaires du ${trouvee.name.toLowerCase()} passent au mardi 18 h ».`,
          lien: "/admin/activites",
        }
      }

      return {
        intention: "modifier_activite",
        titre: `Modifier la fiche de ${trouvee.name}`,
        recapitulatif: `Sur la fiche de ${trouvee.name}, changer ${modifications.join(", ")}. Le reste de la fiche est repris tel quel — relisez les champs avant de valider.`,
        avertissements: [
          "Tous les champs ci-dessous seront enregistrés : vider l'un d'eux l'efface de la fiche.",
          ...(trouvee.img ? [] : ["Cette activité n'a pas de photo."]),
        ],
        champs,
        execution: {
          methode: "PUT",
          url: "/api/admin/activites",
          corps: "formulaire",
          fixes: {
            slug: trouvee.slug,
            whatsapp: trouvee.whatsapp ?? "",
            website: trouvee.website ?? "",
          },
        },
        lien: `/activites/${trouvee.slug}`,
      }
    },
  },

  {
    nom: "aller_a",
    role: "responsable",
    description:
      "Indiquer où se trouve une fonction de l'administration, quand la personne cherche son chemin (« où je mets une photo ? », « comment publier une lettre ? ») ou quand le geste demandé ne peut pas être pré-rempli ici — tout ce qui exige un fichier : lettre d'information, publication, photo, journal d'activité.",
    parametres: {
      chemin: {
        type: "string",
        description: "Adresse de la page où se fait le geste.",
        enum: PAGES.map((p) => p.chemin),
      },
      message: {
        type: "string",
        description: "Une ou deux phrases expliquant quoi y faire, en français simple.",
      },
    },
    obligatoires: ["chemin", "message"],
    preparer(args) {
      const chemin = texte(args.chemin)
      // L'énumération est déjà dans le schéma, mais on revérifie : un modèle
      // peut s'écarter d'un schéma, le code non.
      if (!PAGES.some((p) => p.chemin === chemin)) {
        return { erreur: "Je n'ai pas su trouver la page correspondante." }
      }
      return {
        intention: "aller_a",
        titre: "Où faire cela",
        recapitulatif: texte(args.message) || `Rendez-vous sur ${chemin}.`,
        avertissements: [],
        champs: [],
        lien: chemin,
      }
    },
  },

  {
    nom: "expliquer",
    role: "responsable",
    description:
      "Répondre à une question sur le site ou sur l'administration sans rien modifier, ou demander une précision quand la demande est trop vague pour être pré-remplie.",
    parametres: {
      message: { type: "string", description: "La réponse, en français simple." },
    },
    obligatoires: ["message"],
    preparer(args) {
      const message = texte(args.message)
      if (!message) return { erreur: "Je n'ai pas su quoi répondre." }
      return {
        intention: "expliquer",
        titre: "Réponse",
        recapitulatif: message,
        avertissements: [],
        champs: [],
      }
    },
  },
]

const RANG: Record<Role, number> = { responsable: 1, contenu: 2, super: 3 }

/** Les gestes qu'un rôle donné a le droit de se voir proposer. */
export function intentionsPour(role: Role): Intention[] {
  return INTENTIONS.filter((i) => RANG[role] >= RANG[i.role])
}

/** Traduction du catalogue en outils OpenAI — le modèle ne peut rien inventer d'autre. */
export function outils(role: Role) {
  return intentionsPour(role).map((i) => ({
    type: "function" as const,
    function: {
      name: i.nom,
      description: i.description,
      parameters: {
        type: "object",
        properties: i.parametres,
        required: i.obligatoires,
        additionalProperties: false,
      },
    },
  }))
}

/**
 * Transforme l'appel d'outil du modèle en proposition vérifiée.
 * Tout ce qui n'est pas au catalogue, ou dont les paramètres ne tiennent pas
 * debout, est refusé ici — le modèle ne décide que du geste, jamais de sa
 * validité.
 */
export function preparer(
  nom: string,
  args: Arguments,
  donnees: Donnees,
  role: Role
): Proposition | Echec {
  const intention = intentionsPour(role).find((i) => i.nom === nom)
  if (!intention) {
    return { erreur: "Je ne sais pas encore faire cela depuis cette barre." }
  }
  return intention.preparer(args, donnees)
}
