/**
 * Adresses AssoConnect de l'Union, réunies ici.
 *
 * AssoConnect reste l'outil d'adhésion, de paiement en ligne et d'espace
 * adhérent : le site ne les refait pas (§ 13 du journal des décisions).
 *
 * ⚠️ Ces adresses sont sur `union-rochefort-longvilliers.fr`, le domaine de
 * l'association — qui pointe encore vers AssoConnect. **Le jour où ce domaine
 * basculera vers ce site**, AssoConnect passera sur une sous-adresse et ces
 * deux adresses casseront. C'est pour ce jour-là qu'elles sont rassemblées
 * dans ce fichier : un seul endroit à corriger, au lieu de les chercher dans
 * les composants.
 */

const ASSOCONNECT = "https://www.union-rochefort-longvilliers.fr"

/** Paiement de la cotisation par carte (3D Secure). */
export const ASSOCONNECT_PAIEMENT = `${ASSOCONNECT}/page/1085044-paiement-en-ligne-par-cb`

/** Espace adhérent : connexion, puis retour sur la présentation de l'Union. */
export const ASSOCONNECT_CONNEXION = `${ASSOCONNECT}/contacts/login?redirect=%2Fpage%2F500644-presentation-de-l-union`
