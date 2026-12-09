// Contenu de la section « Vie de l'asso » : édito du bulletin, organigramme
// des dirigeants, comptes rendus d'assemblée générale, repères historiques.
//
// Sources : bulletin « Le Trait d'Union » 2026-2027 (édito) ; déclaration
// préfectorale de la liste des dirigeants (décision de l'organe délibérant du
// 06/12/2023, déclaration établie le 22/04/2024) ; JO du 14 janvier 1926
// (création) ; JO du 08/12/2012 (changement de titre) ; statuts signés.

export const association = {
  nomOfficiel: "Union de Rochefort et Longvilliers",
  rna: "W782000394",
  siret: "391 625 936 00001",
  siege: "Mairie, place des Halles, 78730 Rochefort-en-Yvelines",
  fondation: "15 décembre 1925",
  joCreation: "Journal officiel du 14 janvier 1926",
  joModification:
    "Journal officiel du 8 décembre 2012 (changement de titre : « L'Union de la Jeunesse de Rochefort et Longvilliers » devient « Union de Rochefort et Longvilliers »)",
  email: "secretariat@union-rochefort-longvilliers.com",
}

export const edito = {
  saison: "Saison 2026-2027",
  auteur: "Jean-Christophe Calmejane",
  fonction: "Président de l’UNION",
  paragraphes: [
    "Chers amis de l’Union,",
    "Chaque année associative écrit une nouvelle page de notre histoire commune. Certaines sont placées sous le signe de la continuité ; d’autres marquent une étape de transition. L’année écoulée appartient clairement à cette seconde catégorie.",
    "Elle a d’abord été marquée par la disparition de deux administrateurs, Pierre Capy et Pascal Bouzereau. Tous deux ont contribué, chacun à leur manière, à la vie et au développement de notre association. Nous souhaitons leur rendre ici un hommage sincère et exprimer notre gratitude pour leur engagement au service de l’Union.",
    "Cette année a également été marquée par le renouvellement de l’équipe municipale à Rochefort. Cette nouvelle équipe apporte un élan positif et affiche une volonté claire de soutenir le tissu associatif local. À Longvilliers, la continuité de l’équipe municipale constitue également un élément important de stabilité et de confiance. Nous nous réjouissons de pouvoir poursuivre et renforcer le dialogue engagé avec les municipalités de nos deux communes, dans un esprit de coopération et de confiance au service des habitants et de la vie locale.",
    "Cette année a également vu une évolution importante avec le transfert et la fusion de l’activité tennis au sein du Tennis Club de Bonnelles-Bullion. Ce rapprochement offrira aux pratiquants davantage de possibilités, avec notamment le padel, les compétitions et des installations éclairées en soirée. C’est aussi une décision responsable qui permet à notre association d’alléger ses coûts tout en garantissant une offre sportive plus riche.",
    "Comme beaucoup d’associations, nous devons rester attentifs à l’équilibre de nos comptes. Des efforts ont été engagés pour maîtriser nos dépenses et assurer la pérennité de nos actions. Ces démarches sont essentielles pour préparer l’avenir sereinement.",
    "Cette volonté d’adaptation se traduit également par le lancement, à la rentrée, d’un nouveau site web. Plus moderne et plus accessible, il facilitera l’accès à l’information, valorisera nos activités et renforcera le lien avec nos adhérents et les habitants.",
    "Cette année sera mon dernier éditorial en tant que président de l’Union. Après plusieurs années d’engagement à ce poste, le temps de la relève est venu. Manuel Dupont se prépare à reprendre cette responsabilité l’année prochaine dans le cadre d’une transition que nous souhaitons sereine et constructive.",
    "Au-delà de notre association, nous vivons une période de transformations profondes, illustrées notamment par l’essor de l’intelligence artificielle, sujet sur lequel je travaille pour vous proposer prochainement une conférence. Comme ces évolutions technologiques, les changements que connaît l’Union nous invitent à nous interroger sur ce que nous sommes, et ce qui fera société demain. C’est dans cet esprit que nous abordons l’avenir : avec confiance, en conciliant héritage, innovation et ouverture aux opportunités de demain.",
    "Merci à toutes et à tous pour votre confiance, votre fidélité et votre engagement. Ensemble, poursuivons cette transition non comme une rupture, mais comme une nouvelle étape de notre histoire commune.",
  ],
}

// Organigramme **réorganisé le 9 décembre 2026** (nouveau bureau et nouvelles
// responsabilités transmis par JC, organigramme à l'appui). Il remplace celui
// d'août 2026, qui reposait encore sur les commissions (Activités,
// Communication, Événementiel) ; ces commissions ont laissé place aux cinq
// responsabilités ci-dessous.
// NB : la déclaration des dirigeants en préfecture (avril 2024, décision du
// 06/12/2023) ne correspond plus du tout à cette composition — elle reste à
// mettre à jour auprès de la sous-préfecture de Rambouillet, et c'est
// désormais un changement de président, donc obligatoire sous trois mois.
// `photo` : portrait dans public/media/team/ (ex. "/media/team/dupont.jpg")
export type OrgMembre = { name: string; role?: string; photo?: string }
// `missions` : précisions affichées sous le titre, quand le groupe recouvre
// plusieurs fonctions confiées à la même personne.
export type OrgGroupe = {
  titre: string
  membres: OrgMembre[]
  missions?: string[]
}

export const bureau: OrgMembre[] = [
  {
    name: "Manuel Dupont",
    role: "Président",
    photo: "/media/team/dupont.jpg",
  },
  { name: "Catherine Mariau", role: "Vice-Présidente" },
  {
    name: "Jean-Christophe Calmejane",
    role: "Secrétaire",
    photo: "/media/team/calmejane.jpg",
  },
  // Les deux trésoriers sont à parité : il n'y a plus de trésorier adjoint.
  // Pas de photo pour Patricia Danilo Poirier (demande de JC)
  { name: "Patricia Danilo Poirier", role: "Trésorière" },
  {
    name: "Joël Tisserand",
    role: "Trésorier",
    photo: "/media/team/tisserand.jpg",
  },
]

export const conseilAdministration: OrgMembre[] = [
  { name: "Manuel Dupont", role: "Président" },
  { name: "Catherine Mariau", role: "Vice-Présidente" },
  { name: "Jean-Christophe Calmejane", role: "Secrétaire" },
  { name: "Patricia Danilo Poirier", role: "Trésorière" },
  { name: "Joël Tisserand", role: "Trésorier" },
  {
    name: "Francine Piron",
    role: "Présidente de la section autonome Tir à l’arc",
  },
  { name: "Michel Mesneau", role: "Président de la section autonome Golf" },
  {
    name: "Michel Moulin",
    role: "Responsable de la section autonome Culture et Découvertes",
  },
  { name: "Françoise Moulin" },
  { name: "Hubert Calu" },
  { name: "Francis Poirier" },
  { name: "Jacqueline Lécuyer" },
  { name: "Marie Hélène Calmejane" },
  { name: "Marc Henry" },
  { name: "Daniel Grout" },
  { name: "Martine Merelle" },
  { name: "Jacqueline Daële" },
]

// Les cinq responsabilités transversales de l'organigramme du 9 décembre 2026.
// Elles remplacent les trois commissions précédentes.
export const responsabilites: OrgGroupe[] = [
  {
    titre: "Communication & Événementiel",
    membres: [
      { name: "Jacqueline Lécuyer" },
      { name: "Catherine Mariau" },
      { name: "Manuel Dupont" },
    ],
  },
  {
    titre: "Web Master",
    membres: [{ name: "Jean-Christophe Calmejane" }],
  },
  {
    titre: "Planning & gestion des salles",
    membres: [{ name: "Catherine Mariau" }],
  },
  {
    titre: "Référents des activités",
    membres: [
      { name: "Daniel Grout" },
      { name: "Jacqueline Lécuyer" },
      { name: "Catherine Mariau" },
      { name: "Marc Henry" },
      { name: "Hubert Calu" },
    ],
  },
  {
    titre: "Intendance",
    missions: [
      "Gestion des stocks",
      "Catering réunions",
      "Gestion des contrats d’assurance",
    ],
    membres: [{ name: "Jacqueline Daële" }],
  },
]

// Les trois sections autonomes, qui conduisent leur activité et présentent
// elles-mêmes leur bilan à l'assemblée générale.
export const sectionsAutonomes: OrgGroupe[] = [
  { titre: "Tir à l’arc", membres: [{ name: "Francine Piron" }] },
  { titre: "Golf", membres: [{ name: "Michel Mesneau" }] },
  {
    titre: "Culture et Découvertes",
    membres: [{ name: "Françoise Moulin" }, { name: "Michel Moulin" }],
  },
]

// Comptes rendus d'assemblée générale mis à disposition des adhérents.
// Déposer le PDF dans public/documents/ puis ajouter une entrée ici.
export type AgReport = { titre: string; date: string; fichier: string }

export const comptesRendusAg: AgReport[] = [
  // Exemple :
  // { titre: "Assemblée Générale 2025", date: "23 novembre 2025", fichier: "/documents/cr-ag-2025.pdf" },
]
