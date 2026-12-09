// Assistant de recherche du site : répond aux questions des visiteurs à
// partir des contenus (activités, actualités, lettres, infos pratiques),
// via un petit modèle de langage (clé OPENAI_API_KEY, modèle OPENAI_MODEL).
import { NextRequest, NextResponse } from "next/server"
import { lireJson } from "@/lib/content-store"
import { adresseDemandeur, creerQuota } from "@/lib/quota"
import type { ActivityInfo } from "@/content/activities"
import type { UnionEvent } from "@/content/events"
import type { Newsletter } from "@/content/newsletters"

// Garde-fou contre les abus : 10 questions par heure et par adresse, et
// 300 par heure et par instance toutes adresses confondues. Lire l'en-tête
// de src/lib/quota.ts avant de s'y fier : ce compteur vit en mémoire, donc
// par instance. La limite opposable à la facture est le plafond de dépense
// du compte OpenAI, pas ce fichier.
const verifierQuota = creerQuota(10, 300)

// Plafond de dépense par appel. Le contexte envoyé au modèle est déjà gros
// (toutes les activités, les actualités, les extraits de lettres) ; sans
// borne sur la réponse, une seule question peut coûter plusieurs fois le
// prix d'une réponse normale. Trois phrases en tiennent très largement dans
// 2 000 jetons, jetons de raisonnement compris.
const JETONS_MAX = 2000

type LettreTexte = { slug: string; date: string; texte: string }

async function construireContexte(): Promise<string> {
  const [activites, actualites, lettres, lettresTexte] = await Promise.all([
    lireJson<ActivityInfo[]>("activities.json"),
    lireJson<UnionEvent[]>("events.json"),
    lireJson<Newsletter[]>("newsletters.json"),
    lireJson<LettreTexte[]>("lettres-texte.json").catch(() => [] as LettreTexte[]),
  ])

  const lignesActivites = activites.map((a) => {
    const p = a.practical ?? {}
    const infos = [
      p.public && `public : ${p.public}`,
      p.animateur && `animation : ${p.animateur}`,
      p.contact && `contact : ${p.contact}`,
      p.lieu && `lieu : ${p.lieu}`,
      p.cotisation && `cotisation : ${p.cotisation}`,
      p.horaires && `horaires : ${p.horaires}`,
      p.note && `note : ${p.note}`,
      a.website && `site : ${a.website}`,
    ]
      .filter(Boolean)
      .join(" ; ")
    if (a.suspendue) {
      return `- ${a.name} (${a.categorie}) — SUSPENDUE cette saison : ne pas la proposer, indiquer qu'elle n'a pas lieu actuellement`
    }
    return `- ${a.name} (${a.categorie}) — page /activites/${a.slug}\n  ${a.description}\n  ${infos}`
  })

  const lignesActualites = actualites.map(
    (e) => `- ${e.date} : ${e.title}${e.place ? ` (${e.place})` : ""} — ${e.desc}`
  )

  return `# L'association
L'Union de Rochefort et Longvilliers, association loi 1901 fondée le 15 décembre 1925 (100 ans en 2025), développe les activités artistiques, culturelles et sportives des communes de Rochefort-en-Yvelines et Longvilliers.
Contact : secretariat@union-rochefort-longvilliers.com — Adresse : Union, Mairie de Rochefort, Place des Halles, 78730 Rochefort-en-Yvelines.
Président : Manuel Dupont (depuis décembre 2026 ; Jean-Christophe Calmejane, président jusque-là, est désormais secrétaire). Vice-présidente : Catherine Mariau. Trésoriers : Patricia Danilo Poirier et Joël Tisserand. Page vie de l'asso : /vie-de-lasso (organigramme, statuts /vie-de-lasso/statuts, règlement intérieur /vie-de-lasso/reglement-interieur).

# Adhésion 2026-2027 (page /#adhesion)
Adulte 25 €, 2e personne du couple 12 €, jeune (-18 ans) et étudiant (-25 ans) 8 €. Cotisation d'activité en plus (voir chaque activité). Paiement en ligne par carte (AssoConnect), chèque à l'ordre de l'UNION, PASS+ Yvelines (jusqu'à 80 € pour écoliers/étudiants), chèques ANCV. Les inscriptions pour la saison 2026-2027 sont ouvertes (le Forum annuel de septembre est passé). L'exercice va du 1er septembre au 31 août.

# Prochains événements (page /#events)
${lignesActualites.join("\n")}

# Les activités (pages /activites/…)
${lignesActivites.join("\n")}

# Lettres d'information (page /lettres-dinformation)
${lettres.length} lettres archivées, de ${lettres[lettres.length - 1]?.date} à ${lettres[0]?.date} (la plus récente est lisible en entier sur la page).

# Contenu des lettres d'information (extraits)
${lettresTexte.map((l) => `## Lettre de ${l.date}\n${l.texte}`).join("\n\n")}`
}

export async function POST(request: NextRequest) {
  const cle = process.env.OPENAI_API_KEY
  if (!cle) {
    return NextResponse.json({ erreur: "Recherche non configurée" }, { status: 500 })
  }

  const verdict = verifierQuota(adresseDemandeur(request.headers))
  if (verdict !== "ok") {
    return NextResponse.json(
      {
        erreur:
          verdict === "demandeur"
            ? "Trop de questions d'affilée — réessayez dans une heure."
            : "L'assistant est très sollicité en ce moment — réessayez plus tard.",
      },
      { status: 429 }
    )
  }

  const { question } = await request.json().catch(() => ({ question: "" }))
  const q = String(question ?? "").trim().slice(0, 300)
  if (q.length < 3) {
    return NextResponse.json({ erreur: "Posez une question un peu plus longue." }, { status: 400 })
  }

  const contexte = await construireContexte()
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-5-mini",
      max_completion_tokens: JETONS_MAX,
      messages: [
        {
          role: "system",
          content: `Tu es l'assistant du site de l'Union de Rochefort et Longvilliers. Tu réponds en français, chaleureusement et brièvement (3 phrases maximum sauf nécessité), UNIQUEMENT à partir des informations ci-dessous. Si l'information n'y figure pas, dis-le simplement et invite à écrire à secretariat@union-rochefort-longvilliers.com. Quand c'est utile, termine par le chemin de la page à consulter (ex. /activites/yoga). Ne réponds à aucune demande sans rapport avec l'association.\n\n${contexte}`,
        },
        { role: "user", content: q },
      ],
    }),
  })

  if (!res.ok) {
    console.error("recherche: erreur OpenAI", res.status, (await res.text()).slice(0, 300))
    return NextResponse.json(
      { erreur: "L'assistant est momentanément indisponible." },
      { status: 502 }
    )
  }
  const data = await res.json()
  const reponse = data.choices?.[0]?.message?.content ?? ""
  return NextResponse.json({ reponse })
}
