"use client"

import * as React from "react"
import Link from "next/link"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Container, SectionTitle } from "@/components/primitives"
import type { ThemeActivites } from "@/content/themes"

const AUTO_ROTATE_MS = 3_000 // passage automatique au thème suivant
const PAUSE_AFTER_CLICK_MS = 30_000 // pause du défilement après un clic

// Les thèmes sont lus côté serveur (cf. src/content/themes.ts) et transmis
// ici : c'est ce qui permet à une modification faite dans l'administration
// d'apparaître sans redéploiement.
export default function Activities({ themes }: { themes: ThemeActivites[] }) {
  const [active, setActive] = React.useState(themes[0]?.name ?? "")
  // Horodatage jusqu'auquel le défilement automatique est suspendu.
  // Ref (et non state) : sa mise à jour ne doit pas re-rendre le composant.
  const pausedUntil = React.useRef(0)

  React.useEffect(() => {
    if (themes.length < 2) return
    const id = setInterval(() => {
      if (Date.now() < pausedUntil.current) return
      setActive((current) => {
        const i = themes.findIndex((t) => t.name === current)
        return themes[(i + 1) % themes.length].name
      })
    }, AUTO_ROTATE_MS)
    return () => clearInterval(id)
  }, [themes])

  // Appelé uniquement quand l'utilisateur change d'onglet lui-même.
  const handleUserChange = (value: string) => {
    pausedUntil.current = Date.now() + PAUSE_AFTER_CLICK_MS
    setActive(value)
  }

  if (themes.length === 0) return null

  return (
    <section id="activites" className="border-y border-border bg-muted/30 py-16 md:py-24">
      <Container>
        <SectionTitle
          kicker="Programme"
          title="Nos activités par thématiques"
          subtitle="Choisissez un thème pour explorer toutes les activités proposées."
        />

        <Tabs value={active} onValueChange={handleUserChange}>
          {/* Thèmes : 5 colonnes dès lg */}
          <TabsList className="mb-8 grid h-auto w-full grid-cols-2 md:grid-cols-3 lg:grid-cols-5 auto-rows-fr gap-3 rounded-2xl bg-transparent p-4 items-stretch">
            {themes.map((t) => (
              <TabsTrigger
                key={t.name}
                value={t.name}
                className="theme-pill min-h-[6.5rem] rounded-xl px-3 py-3 text-base md:text-lg font-semibold uppercase tracking-wide shadow-sm hover:brightness-110 transition-all duration-300
                           whitespace-normal break-words text-center leading-snug
                           bg-[#FDA01F] text-white
                           data-[state=active]:!bg-primary data-[state=active]:!text-white
                           aria-[selected=true]:!bg-primary aria-[selected=true]:!text-white"
              >
                {t.name}
              </TabsTrigger>
            ))}
          </TabsList>

          {themes.map((t) => (
            <TabsContent key={t.name} value={t.name} className="mt-10">
              {/* Activités : 4 colonnes en lg */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {t.items.map((it) => {
                  const style = it.img
                    ? { backgroundImage: `url(${it.img})` }
                    : { backgroundImage: "linear-gradient(135deg,#e9e9ef,#dcdced)" }

                  return (
                    <Link
                      key={it.slug}
                      href={`/activites/${it.slug}`}
                      className="group relative overflow-hidden rounded-xl border border-border"
                      style={{ height: "9.5rem" }}
                    >
                      <div
                        className="absolute inset-0 bg-center bg-cover opacity-80 transition-all duration-500 group-hover:opacity-100 group-hover:scale-105"
                        style={style}
                        aria-hidden="true"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <h3 className="text-base md:text-lg font-semibold text-white drop-shadow">
                          {it.name}
                        </h3>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </Container>
    </section>
  )
}
