"use client"

import { motion, useReducedMotion } from "framer-motion"
import { Calendar, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/primitives"

export default function Hero() {
  const reduceMotion = useReducedMotion()

  // Oscillation marquée toutes les ~15 s pour l'image de droite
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
    <section className="relative overflow-hidden border-b border-border">
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 py-16 md:grid-cols-2 md:py-24">
          {/* Colonne gauche : texte */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <CheckCircle2 className="h-4 w-4" /> L’Union fête ses 100 ans !
            </p>
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
              Partager, créer, bouger —{" "}
              <span className="block text-primary">
                Depuis 100 ans, ensemble au village
              </span>
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              L’Union de Rochefort Longvilliers anime la vie locale et crée de la
              convivialité, à travers ses activités culturelles, sportives et
              solidaires ouvertes à toutes et tous.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild className="rounded-2xl text-base md:text-lg text-white px-6 py-3">
                <a href="#activites">Découvrir les activités</a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-2xl text-base md:text-lg px-6 py-3"
              >
                <a href="#events" className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4" /> Agenda
                </a>
              </Button>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-4 text-center sm:max-w-md">
              {[
                { k: "+28", l: "activités" },
                { k: "100%", l: "bénévolat" },
                { k: "+300", l: "adhérents" },
              ].map((stat) => (
                <div
                  key={stat.l}
                  className="rounded-2xl border border-border bg-background/60 p-4 backdrop-blur"
                >
                  <div className="text-2xl font-bold">{stat.k}</div>
                  <div className="text-xs text-muted-foreground">{stat.l}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Colonne droite : image animée */}
          <div className="hidden md:flex justify-center">
            <motion.img
              src="/media/L-Union.jpg"
              alt="Photo historique de l’Union"
              className="max-h-[480px] w-auto rounded-2xl shadow-lg border border-border object-contain"
              {...floatAnim}
            />
          </div>
        </div>
      </Container>
    </section>
  )
}
