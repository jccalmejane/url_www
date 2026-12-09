/**
 * Routine quotidienne : retire de l'agenda les actualités dépassées depuis
 * plus de trois semaines (§ 2.3 des spécifications).
 *
 * Déclenchée par Vercel (voir vercel.json), qui appelle cette adresse une
 * fois par nuit avec l'en-tête `Authorization: Bearer <CRON_SECRET>`.
 *
 * ⚠️ Rien n'est détruit : chaque actualité retirée est déplacée dans
 * `actualites-archivees.json`, avec la date de son archivage. La remettre en
 * ligne, si besoin, est une affaire de copier-coller.
 *
 * Les sorties des activités ne sont PAS touchées : elles disparaissent des
 * actualités de l'accueil par simple filtrage à l'affichage, mais restent sur
 * la page de leur activité, où elles racontent la saison.
 */
import { NextResponse } from "next/server"
import { lireJson, ecrireJson } from "@/lib/content-store"
import { rafraichir } from "@/lib/rafraichir"
import { estDepassee } from "@/lib/peremption"
import type { UnionEvent } from "@/content/events"

const FICHIER = "events.json"
const ARCHIVE = "actualites-archivees.json"

export type ActualiteArchivee = UnionEvent & { archiveeLe: string }

// Pas de mise en cache : la routine doit lire l'état réel à chaque passage.
export const dynamic = "force-dynamic"

/**
 * Vercel envoie `Authorization: Bearer <CRON_SECRET>`. Sans secret configuré,
 * on refuse tout : mieux vaut une routine qui ne tourne pas qu'une adresse
 * publique capable de vider l'agenda.
 */
function autorise(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return false
  return request.headers.get("authorization") === `Bearer ${secret}`
}

export async function GET(request: Request) {
  if (!autorise(request)) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  const actualites = await lireJson<UnionEvent[]>(FICHIER)
  const perimees = actualites.filter((ev) => estDepassee(ev))

  if (perimees.length === 0) {
    return NextResponse.json({ ok: true, archivees: 0, restantes: actualites.length })
  }

  const archiveeLe = new Date().toISOString().slice(0, 10)
  const archive = await lireJson<ActualiteArchivee[]>(ARCHIVE).catch(
    () => [] as ActualiteArchivee[]
  )
  // Les plus récemment archivées en tête.
  archive.unshift(...perimees.map((ev) => ({ ...ev, archiveeLe })))
  await ecrireJson(ARCHIVE, archive)

  const restantes = actualites.filter((ev) => !estDepassee(ev))
  await ecrireJson(FICHIER, restantes)
  rafraichir(FICHIER)

  console.log(
    `[purger-actualites] ${perimees.length} archivée(s) : ` +
      perimees.map((e) => `${e.quand} ${e.title}`).join(", ")
  )

  return NextResponse.json({
    ok: true,
    archivees: perimees.length,
    restantes: restantes.length,
    titres: perimees.map((e) => e.title),
  })
}
