// Migration ponctuelle : exporte les contenus définis en TypeScript vers
// data/content/*.json, pour que l'interface d'administration puisse les
// modifier. À lancer une seule fois : npx tsx scripts/export-content.ts
import fs from "node:fs"
import path from "node:path"
import { activities } from "../src/content/activities"
import { newsletters } from "../src/content/newsletters"
import { events } from "../src/content/events"
import { themes } from "../src/content/site-data"

const outDir = path.join(__dirname, "..", "data", "content")
fs.mkdirSync(outDir, { recursive: true })

// Catégorie de chaque activité, déduite des thèmes actuels
const categorieBySlug = new Map<string, string>()
for (const t of themes) {
  for (const a of t.items) categorieBySlug.set(a.slug, t.name)
}

const activitiesWithCat = activities.map((a) => ({
  ...a,
  categorie: categorieBySlug.get(a.slug) ?? "Activités culturelles",
}))

fs.writeFileSync(
  path.join(outDir, "activities.json"),
  JSON.stringify(activitiesWithCat, null, 2),
  "utf8"
)
fs.writeFileSync(
  path.join(outDir, "newsletters.json"),
  JSON.stringify(newsletters, null, 2),
  "utf8"
)
fs.writeFileSync(path.join(outDir, "events.json"), JSON.stringify(events, null, 2), "utf8")

console.log(
  "OK —",
  activitiesWithCat.length,
  "activités,",
  newsletters.length,
  "lettres,",
  events.length,
  "actualités"
)
