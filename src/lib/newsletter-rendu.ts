// Rendu des publications (lettres d'information) en HTML.
//
// Une seule source pour trois usages, afin que l'administrateur voie
// exactement ce que recevront les adhérents :
//   - l'éditeur (/admin/publications) affiche chaque bloc avec blocHtml ;
//   - la page publique (/publications/<slug>) aussi ;
//   - l'export e-mail (emailHtml) assemble les mêmes blocs dans une mise en
//     page en tableaux, seule comprise par toutes les messageries (Gmail,
//     Outlook…), avec styles « en ligne ».
// Module pur (sans React ni Node) : utilisable côté serveur et navigateur.
import type {
  Alignement,
  BlocColonnes,
  BlocSimple,
  BlocStyle,
  Disposition,
  Publication,
  Reseau,
  Theme,
} from "@/content/publications"
import { htmlSain } from "@/lib/html-sain"

export type ThemeComplet = Required<Theme>

export const THEME_DEFAUT: ThemeComplet = {
  fondPage: "#efebe7",
  fondContenu: "#ffffff",
  largeur: 600,
  police: "Verdana, Geneva, sans-serif",
  couleurTexte: "#333333",
  couleurPrincipale: "#6d3cc1",
  couleurLiens: "#6d3cc1",
}

export const POLICES = [
  { valeur: "Verdana, Geneva, sans-serif", label: "Verdana" },
  { valeur: "Arial, Helvetica, sans-serif", label: "Arial" },
  { valeur: "'Trebuchet MS', Tahoma, sans-serif", label: "Trebuchet" },
  { valeur: "Georgia, 'Times New Roman', serif", label: "Georgia" },
  { valeur: "Tahoma, Geneva, sans-serif", label: "Tahoma" },
]

export const MARGE = 24 // marge intérieure gauche/droite de la lettre (px)
export const ECART = 16 // espace entre colonnes et entre blocs (px)

// Thème complété par les valeurs par défaut ; toute valeur invalide est
// ignorée (les valeurs sont injectées telles quelles dans des styles).
export function themeComplet(t?: Theme): ThemeComplet {
  const d = THEME_DEFAUT
  return {
    fondPage: couleur(t?.fondPage, d.fondPage),
    fondContenu: couleur(t?.fondContenu, d.fondContenu),
    largeur: borne(t?.largeur, 480, 800, d.largeur),
    police: POLICES.some((p) => p.valeur === t?.police) ? (t?.police as string) : d.police,
    couleurTexte: couleur(t?.couleurTexte, d.couleurTexte),
    couleurPrincipale: couleur(t?.couleurPrincipale, d.couleurPrincipale),
    couleurLiens: couleur(t?.couleurLiens, d.couleurLiens),
  }
}

// Proportions des colonnes pour chaque disposition
export const PROPORTIONS: Record<Disposition, number[]> = {
  "1-1": [1, 1],
  "1-2": [1, 2],
  "2-1": [2, 1],
  "1-1-1": [1, 1, 1],
  "1-1-1-1": [1, 1, 1, 1],
}

export function largeursColonnes(disposition: Disposition, dispo: number): number[] {
  const parts = PROPORTIONS[disposition]
  const total = parts.reduce((a, b) => a + b, 0)
  const utile = dispo - ECART * (parts.length - 1)
  return parts.map((p) => Math.floor((utile * p) / total))
}

export type OptionsRendu = {
  origine: string // préfixe des liens internes ("" sur le site, URL du site dans l'e-mail)
  largeur: number // place disponible pour le bloc, en px
  editeur?: boolean // affiche des repères pour les blocs encore vides
}

// ——— Utilitaires de sécurité ———

export function echapper(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function couleur(c: string | undefined, defaut: string): string {
  return c && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : defaut
}

function lienSur(u: string | undefined): string {
  const v = (u ?? "").trim()
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v)) return v
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(v)) return `mailto:${v}`
  if (/^www\./i.test(v)) return `https://${v}`
  return "#"
}

function absolu(u: string, origine: string): string {
  return u.startsWith("/") && !u.startsWith("//") ? origine + u : u
}

function url(u: string | undefined, o: OptionsRendu): string {
  return echapper(absolu(lienSur(u), o.origine))
}

function borne(n: number | undefined, min: number, max: number, defaut: number): number {
  const v = Number(n)
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : defaut
}

function aligne(a: string | undefined, defaut: Alignement): Alignement {
  return a === "left" || a === "center" || a === "right" ? a : defaut
}

function margeAlign(a: Alignement | undefined): string {
  return a === "left" ? "0" : a === "right" ? "0 0 0 auto" : "0 auto"
}

function repere(texte: string, o: OptionsRendu): string {
  if (!o.editeur) return ""
  return `<div style="padding:20px;border:2px dashed #cbd5e1;border-radius:8px;text-align:center;color:#94a3b8;font-family:Arial,sans-serif;font-size:13px">${echapper(texte)}</div>`
}

function legende(texte: string | undefined, t: ThemeComplet): string {
  if (!texte) return ""
  return `<p style="margin:6px 0 0;font-family:${t.police};font-size:13px;font-style:italic;color:#666666;text-align:center">${echapper(texte)}</p>`
}

// Les liens du texte enrichi prennent la couleur des liens de la lettre
function liensColores(html: string, t: ThemeComplet): string {
  return html.replace(/<a /g, `<a style="color:${t.couleurLiens};text-decoration:underline" `)
}

export function styleTexte(s?: BlocStyle): string {
  if (!s) return ""
  const regles: string[] = []
  if (s.align && ["left", "center", "right", "justify"].includes(s.align)) {
    regles.push(`text-align:${s.align}`)
  }
  const fond = s.fond ? couleur(s.fond, "") : ""
  if (fond) regles.push(`background-color:${fond}`)
  if (s.arrondi) regles.push(`border-radius:${borne(s.arrondi, 0, 40, 0)}px`)
  const ep = borne(s.bordureEpaisseur, 0, 10, 0)
  if (ep > 0) {
    const st = ["solid", "dashed", "dotted"].includes(s.bordureStyle ?? "") ? s.bordureStyle : "solid"
    const trait = `${ep}px ${st} ${couleur(s.bordureCouleur, "#000000")}`
    const cotes = s.bordureCotes ?? ["haut", "droite", "bas", "gauche"]
    const css = { haut: "top", droite: "right", bas: "bottom", gauche: "left" } as const
    for (const c of cotes) regles.push(`border-${css[c]}:${trait}`)
  }
  if (fond || ep > 0) regles.push("padding:12px 16px")
  return regles.join(";")
}

export function idYoutube(lien: string): string | null {
  const m = lien.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}

export const RESEAUX: Record<Reseau, { label: string; couleur?: string }> = {
  facebook: { label: "Facebook", couleur: "#1877f2" },
  instagram: { label: "Instagram", couleur: "#c13584" },
  youtube: { label: "YouTube", couleur: "#e62117" },
  site: { label: "Site web" }, // couleur principale de la lettre
  email: { label: "Nous écrire", couleur: "#555555" },
}

// ——— Rendu d'un bloc ———

export function blocHtml(bloc: BlocSimple, t: ThemeComplet, o: OptionsRendu): string {
  const police = `font-family:${t.police}`
  switch (bloc.type) {
    case "titre": {
      const niveau = bloc.niveau === 1 || bloc.niveau === 3 ? bloc.niveau : 2
      const taille = { 1: 28, 2: 22, 3: 17 }[niveau]
      const bandeau = bloc.bandeau !== false
      const texte = couleur(bloc.couleur, bandeau ? "#ffffff" : t.couleurPrincipale)
      // Police propre au titre si elle est connue, sinon celle du document.
      // On ne retient qu'une valeur de POLICES : le style est injecté tel
      // quel, rien d'autre n'a le droit d'y entrer.
      const policeTitre = POLICES.some((p) => p.valeur === bloc.police)
        ? `font-family:${bloc.police}`
        : police
      // Gras : le choix de l'auteur l'emporte ; sans choix, on garde la règle
      // d'origine (seul le petit niveau était en gras).
      const gras = bloc.gras ?? niveau === 3
      const styles = [
        "margin:0",
        policeTitre,
        `font-size:${taille}px`,
        "line-height:1.25",
        `font-weight:${gras ? "bold" : "normal"}`,
        `font-style:${bloc.italique ? "italic" : "normal"}`,
        `color:${texte}`,
        `text-align:${aligne(bloc.align, "left")}`,
      ]
      if (bandeau) {
        styles.push(`background-color:${couleur(bloc.fond, t.couleurPrincipale)}`, "padding:8px 12px")
      }
      return `<h${niveau} style="${styles.join(";")}">${echapper(bloc.texte)}</h${niveau}>`
    }

    case "texte": {
      const contenu = bloc.html
        ? liensColores(htmlSain(bloc.html), t)
        : echapper(bloc.texte).replace(/\n/g, "<br>")
      const brut = bloc.style?.interligne ?? ""
      const interligne = /^\d(\.\d{1,2})?$/.test(brut) ? brut : "1.5"
      return `<div style="${police};font-size:15px;line-height:${interligne};color:${t.couleurTexte};${styleTexte(bloc.style)}">${contenu}</div>`
    }

    case "image": {
      if (!bloc.src) return repere("Image : choisissez une photo dans le panneau de droite", o)
      const w = Math.round((o.largeur * borne(bloc.largeur, 10, 100, 100)) / 100)
      let img = `<img src="${url(bloc.src, o)}" alt="${echapper(bloc.alt ?? bloc.legende ?? "")}" width="${w}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;border-radius:${borne(bloc.arrondi, 0, 40, 0)}px;margin:${margeAlign(aligne(bloc.align, "center"))}">`
      if (bloc.lien) img = `<a href="${url(bloc.lien, o)}" target="_blank" style="text-decoration:none">${img}</a>`
      return `<div>${img}${legende(bloc.legende, t)}</div>`
    }

    case "galerie": {
      if (bloc.photos.length === 0) return repere("Galerie : ajoutez des photos dans le panneau de droite", o)
      const cols = bloc.colonnes === 2 ? 2 : 3
      const ecart = 8
      const w = Math.floor((o.largeur - ecart * (cols - 1)) / cols)
      const lignes: string[] = []
      for (let i = 0; i < bloc.photos.length; i += cols) {
        const cellules = Array.from({ length: cols }, (_, k) => {
          const src = bloc.photos[i + k]
          const pad = `padding:0 ${k < cols - 1 ? ecart : 0}px ${ecart}px 0`
          return src
            ? `<td width="${w}" valign="top" style="width:${w}px;vertical-align:top;${pad}"><img src="${url(src, o)}" alt="" width="${w}" style="display:block;width:100%;height:auto;border:0;border-radius:6px"></td>`
            : `<td width="${w}" style="width:${w}px;${pad}"></td>`
        })
        lignes.push(`<tr>${cellules.join("")}</tr>`)
      }
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;table-layout:fixed">${lignes.join("")}</table>${legende(bloc.legende, t)}`
    }

    case "bouton": {
      const fond = couleur(bloc.fond, t.couleurPrincipale)
      const texte = couleur(bloc.couleur, "#ffffff")
      const r = borne(bloc.arrondi, 0, 40, 8)
      const align = aligne(bloc.align, "center")
      const pleine = Boolean(bloc.pleineLargeur)
      return `<div style="text-align:${align}"><table role="presentation" cellpadding="0" cellspacing="0" border="0"${pleine ? ' width="100%"' : ""} style="border-collapse:separate;margin:${margeAlign(align)}"><tr><td align="center" bgcolor="${fond}" style="border-radius:${r}px;background-color:${fond}"><a href="${url(bloc.lien, o)}" target="_blank" style="display:${pleine ? "block" : "inline-block"};padding:11px 24px;${police};font-size:15px;font-weight:bold;line-height:1.2;color:${texte};text-decoration:none;border-radius:${r}px">${echapper(bloc.texte)}</a></td></tr></table></div>`
    }

    case "separateur": {
      const style = ["solid", "double", "dashed", "dotted"].includes(bloc.style ?? "")
        ? (bloc.style as string)
        : "double"
      const ep = borne(bloc.epaisseur, 1, 12, style === "double" ? 4 : 1)
      return `<div style="border-top:${style === "double" ? Math.max(3, ep) : ep}px ${style} ${couleur(bloc.couleur, "#a1887f")};height:0;line-height:0;font-size:0;margin:6px 0">&nbsp;</div>`
    }

    case "espaceur": {
      const h = borne(bloc.hauteur, 4, 160, 32)
      return `<div style="height:${h}px;line-height:${h}px;font-size:1px">&nbsp;</div>`
    }

    case "agenda": {
      const lignes = bloc.lignes.filter((l) => l.date || l.texte)
      if (lignes.length === 0) return repere("Agenda : ajoutez des dates dans le panneau de droite", o)
      const c = couleur(bloc.couleurDate, t.couleurPrincipale)
      return `<div style="${police};font-size:15px;line-height:1.5;color:${t.couleurTexte}">${lignes
        .map(
          (l) =>
            `<p style="margin:0 0 4px">– <strong style="color:${c}">${echapper(l.date)}</strong>${l.texte ? ` : ${echapper(l.texte)}` : ""}</p>`
        )
        .join("")}</div>`
    }

    case "video": {
      if (!bloc.url) return repere("Vidéo : collez l'adresse YouTube dans le panneau de droite", o)
      const id = idYoutube(bloc.url)
      const lien = url(bloc.url, o)
      const vignette = id
        ? `<a href="${lien}" target="_blank" style="text-decoration:none"><img src="https://img.youtube.com/vi/${id}/hqdefault.jpg" alt="Vidéo" width="${o.largeur}" style="display:block;width:100%;height:auto;border:0;border-radius:8px"></a>`
        : ""
      return `<div>${vignette}<p style="margin:8px 0 0;text-align:center;${police};font-size:15px"><a href="${lien}" target="_blank" style="color:${t.couleurLiens};font-weight:bold;text-decoration:none">▶ Regarder la vidéo</a></p>${legende(bloc.legende, t)}</div>`
    }

    case "reseaux": {
      const liens = bloc.liens.filter((l) => l.url)
      if (liens.length === 0) return repere("Réseaux : renseignez au moins une adresse dans le panneau de droite", o)
      return `<div style="text-align:${aligne(bloc.align, "center")}">${liens
        .map((l) => {
          const r = RESEAUX[l.reseau] ?? RESEAUX.site
          return `<a href="${url(l.url, o)}" target="_blank" style="display:inline-block;margin:3px 4px;padding:7px 14px;border-radius:16px;background-color:${r.couleur ?? t.couleurPrincipale};color:#ffffff;${police};font-size:13px;font-weight:bold;text-decoration:none">${r.label}</a>`
        })
        .join("")}</div>`
    }

    case "qrcode": {
      if (!bloc.url) return repere("QR code : indiquez l'adresse à encoder dans le panneau de droite", o)
      const taille = borne(bloc.taille, 80, 300, 140)
      const src = `${o.origine}/api/qrcode?d=${encodeURIComponent(bloc.url)}`
      return `<div style="text-align:${aligne(bloc.align, "center")}"><img src="${echapper(src)}" alt="QR code" width="${taille}" height="${taille}" style="display:inline-block;width:${taille}px;height:${taille}px;border:0"></div>${legende(bloc.legende, t)}`
    }
  }
}

// ——— Export e-mail ———

function colonnesEmail(bloc: BlocColonnes, t: ThemeComplet, o: OptionsRendu): string {
  const fond = bloc.fond ? couleur(bloc.fond, "") : ""
  const pad = fond ? 12 : 0
  const largeurs = largeursColonnes(bloc.disposition, o.largeur - 2 * pad)
  const va = bloc.alignVertical === "middle" || bloc.alignVertical === "bottom" ? bloc.alignVertical : "top"
  const cellules = largeurs.map((w, i) => {
    const contenu = (bloc.colonnes[i] ?? [])
      .map((b) => blocHtml(b, t, { ...o, largeur: w }))
      .join(`<div style="height:${ECART}px;line-height:${ECART}px;font-size:1px">&nbsp;</div>`)
    const ecart =
      i < largeurs.length - 1
        ? `<td class="ecart" width="${ECART}" style="width:${ECART}px;font-size:1px;line-height:1px">&nbsp;</td>`
        : ""
    return `<td class="col" width="${w}" valign="${va}" style="width:${w}px;vertical-align:${va}">${contenu}</td>${ecart}`
  })
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${fond ? ` bgcolor="${fond}"` : ""} style="border-collapse:collapse${fond ? `;background-color:${fond}` : ""}"><tr><td style="padding:${pad}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>${cellules.join("")}</tr></table></td></tr></table>`
}

export function emailHtml(pub: Pick<Publication, "slug" | "titre" | "blocs" | "theme" | "resume">, origine: string): string {
  const t = themeComplet(pub.theme)
  const L = t.largeur
  const o: OptionsRendu = { origine, largeur: L - 2 * MARGE }
  const lignes = pub.blocs
    .map(
      (b) =>
        `<tr><td class="bloc" style="padding:8px ${MARGE}px">${b.type === "colonnes" ? colonnesEmail(b, t, o) : blocHtml(b, t, o)}</td></tr>`
    )
    .join("\n")
  const versionWeb = pub.slug ? `${origine}/publications/${pub.slug}` : origine
  const petit = `font-family:${t.police};font-size:12px;color:#777777`
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${echapper(pub.titre)}</title>
<style>
  body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; }
  img { border: 0; outline: none; text-decoration: none; }
  a { color: ${t.couleurLiens}; }
  @media (max-width: ${L + 20}px) {
    .conteneur { width: 100% !important; }
    .col { display: block !important; width: 100% !important; }
    .ecart { display: block !important; width: 100% !important; height: ${ECART}px !important; }
    .bloc { padding-left: 16px !important; padding-right: 16px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${t.fondPage}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${echapper(pub.resume ?? "")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${t.fondPage}" style="background-color:${t.fondPage}">
<tr><td align="center" style="padding:16px 8px">
<p style="margin:0 0 12px;${petit};text-align:center">Si vous ne visualisez pas correctement cette lettre, <a href="${echapper(versionWeb)}" style="color:#777777">lisez-la en ligne</a>.</p>
<table role="presentation" class="conteneur" width="${L}" cellpadding="0" cellspacing="0" border="0" bgcolor="${t.fondContenu}" style="width:${L}px;max-width:100%;background-color:${t.fondContenu}">
<tr><td style="height:16px;font-size:1px;line-height:1px">&nbsp;</td></tr>
${lignes}
<tr><td style="height:16px;font-size:1px;line-height:1px">&nbsp;</td></tr>
</table>
<p style="margin:12px 0 0;${petit};text-align:center">Union de Rochefort et Longvilliers — association loi 1901</p>
</td></tr>
</table>
</body>
</html>`
}
