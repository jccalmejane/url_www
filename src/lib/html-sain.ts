// Nettoyage du HTML produit par l'éditeur de texte enrichi.
// Seules les balises et attributs de mise en forme sont conservés : tout
// script, événement (onclick…) ou lien javascript: est supprimé.

const BALISES_OK = new Set([
  "b", "strong", "i", "em", "u", "s", "strike", "sup", "sub",
  "a", "br", "p", "div", "span", "ul", "ol", "li", "font",
])

const ATTRS_OK: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel"]),
  font: new Set(["color", "face", "size"]),
  span: new Set(["style"]),
  div: new Set(["style"]),
  p: new Set(["style"]),
  li: new Set(["style"]),
  ul: new Set(["style"]),
  ol: new Set(["style"]),
}

// Propriétés CSS autorisées dans un attribut style
const CSS_OK = /^(color|background-color|font-size|font-family|text-align|font-weight|font-style|text-decoration)$/i

function styleSain(valeur: string): string {
  return valeur
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .filter((d) => {
      const [prop, val] = d.split(":").map((x) => x?.trim() ?? "")
      if (!CSS_OK.test(prop)) return false
      return !/expression|javascript:|url\s*\(/i.test(val)
    })
    .join("; ")
}

function attributsSains(balise: string, brut: string): string {
  const permis = ATTRS_OK[balise]
  if (!permis) return ""
  const sortie: string[] = []
  for (const m of brut.matchAll(/([a-zA-Z-]+)\s*=\s*"([^"]*)"|([a-zA-Z-]+)\s*=\s*'([^']*)'/g)) {
    const nom = (m[1] ?? m[3] ?? "").toLowerCase()
    let valeur = m[2] ?? m[4] ?? ""
    if (!permis.has(nom)) continue
    if (nom === "href") {
      if (!/^(https?:\/\/|mailto:|\/|#)/i.test(valeur.trim())) continue
      sortie.push('target="_blank"', 'rel="noopener noreferrer"')
    }
    if (nom === "style") {
      valeur = styleSain(valeur)
      if (!valeur) continue
    }
    if (nom === "target" || nom === "rel") continue // ajoutés avec href
    sortie.push(`${nom}="${valeur.replace(/"/g, "&quot;")}"`)
  }
  return sortie.length ? " " + [...new Set(sortie)].join(" ") : ""
}

export function htmlSain(html: string): string {
  return (
    html
      // Supprime purement et simplement scripts, styles et iframes
      .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
      .replace(/<(script|style|iframe|object|embed)[^>]*>/gi, "")
      // Reconstruit chaque balise restante à partir de la liste blanche
      .replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (_tout, nom: string, attrs: string) => {
        const balise = nom.toLowerCase()
        if (!BALISES_OK.has(balise)) return ""
        const fermante = /^<\//.test(_tout)
        if (fermante) return `</${balise}>`
        if (balise === "br") return "<br>"
        return `<${balise}${attributsSains(balise, attrs)}>`
      })
  )
}
