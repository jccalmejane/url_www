"use client"

import * as React from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/primitives"
import { nav } from "@/content/site-data"
import AiSearch from "@/components/ai-search"

export default function Header() {
  const reduceMotion = useReducedMotion()
  const [open, setOpen] = React.useState(false)

  // Oscillation marquée du logo toutes les ~7 s
  const floatAnim = reduceMotion
    ? {}
    : {
        animate: {
          rotate: [0, 4, -4, 0],
          scale: [1, 1.05, 0.95, 1],
        },
        transition: {
          duration: 3,
          repeat: Infinity,
          repeatDelay: 4,
          ease: "easeInOut" as const,
        },
      }

  return (
    <header className="sticky inset-x-0 top-0 z-50 header-blur">
      <Container>
        <div className="flex h-16 items-center justify-between sm:h-20 md:h-36">
          {/* Logo animé avec halo au survol */}
          <Link href="/#top" className="flex items-center gap-3" onClick={() => setOpen(false)}>
            <motion.img
              src="/media/logo.png"
              alt="L’Union Rochefort-Longvilliers"
              className="h-14 w-auto sm:h-16 md:h-32"
              whileHover={{
                scale: 1.08,
                rotate: 2,
                filter: "drop-shadow(0 0 14px rgba(0, 0, 0, 0.2))",
              }}
              whileTap={{ scale: 0.96 }}
              {...floatAnim}
            />
          </Link>

          {/* Navigation bureau — à partir de `lg` (1024 px) et non `md` (768 px) :
              les six rubriques plus le logo et le bouton d'adhésion ne tiennent
              pas sur une ligne avant ~950 px, et le bouton débordait de la
              fenêtre en faisant apparaître une barre de défilement horizontale.
              En dessous, c'est le menu replié qui prend le relais. */}
          <nav className="hidden items-center gap-3 lg:flex">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="rounded-xl px-4 py-2 text-sm font-medium text-primary hover:text-primary hover:bg-yellow-400 transition-colors"
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {/* Bouton Adhésion (caché sur les plus petits écrans : repris dans le menu) */}
            <Button
              asChild
              className="hidden rounded-2xl bg-primary border-primary text-white hover:bg-yellow-400 hover:text-primary transition-colors sm:inline-flex"
              size="sm"
            >
              <Link href="/#adhesion">Adhésion et dons</Link>
            </Button>

            {/* Bouton menu mobile */}
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border text-primary lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Barre de recherche IA, sous les rubriques */}
        <div className="-mt-2 pb-3 md:-mt-8">
          <AiSearch />
        </div>
      </Container>

      {/* Panneau de navigation mobile */}
      {open && (
        <nav className="border-t border-border bg-white/95 backdrop-blur lg:hidden">
          <Container>
            <ul className="flex flex-col py-2">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl px-3 py-3 font-medium text-primary hover:bg-yellow-400"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/#adhesion"
                  onClick={() => setOpen(false)}
                  className="mt-1 mb-2 block rounded-xl bg-primary px-3 py-3 text-center font-semibold text-white"
                >
                  Adhésion et dons
                </Link>
              </li>
            </ul>
          </Container>
        </nav>
      )}
    </header>
  )
}
