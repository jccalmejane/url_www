import { Users, Target, Map } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container, SectionTitle } from "@/components/primitives"

// Collectivités qui soutiennent l'Union : logo, nom affiché et site officiel.
const PARTENAIRES = [
  {
    nom: "Rochefort-en-Yvelines",
    logo: "/media/armes-rochefort.jpg",
    site: "https://www.rey78.fr/",
  },
  {
    nom: "Longvilliers",
    logo: "/media/armes-longvilliers.png",
    site: "https://www.longvilliers.fr/",
  },
  {
    nom: "Rambouillet Territoires",
    logo: "/media/armes-parc-chevreuse.png",
    site: "https://www.rt78.fr/",
  },
]

export default function UnionSection() {
  const features = [
    {
      icon: Users,
      title: "Ouverte à toutes et tous",
      text: "Des activités intergénérationnelles, accessibles et conviviales.",
    },
    {
      icon: Target,
      title: "Des ateliers toute l’année",
      text: "Pratique régulière, découvertes ponctuelles et événements thématiques.",
    },
    {
      icon: Map,
      title: "Ancrés dans notre territoire",
      text: "Nous sommes épaulés par les mairies de Rochefort-en-Yvelines et Longvilliers, ainsi que par le Parc naturel de la Haute Vallée de Chevreuse.",
    },
  ]

  return (
    <section
      id="union"
      className="relative z-10 overflow-hidden py-16 md:py-24 border-b border-border min-h-[70vh]"
    >
      {/* Voile noir opaque sous la vidéo */}
      <div className="absolute inset-0 -z-30 bg-black" />

      {/* Vidéo pleine largeur */}
      <video
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
      >
        <source src="/media/intro-home-foret.mp4" type="video/mp4" />
        Votre navigateur ne supporte pas la vidéo.
      </video>

      {/* Contenu */}
      <Container>
        <div className="mx-auto max-w-3xl rounded-2xl bg-black/25 px-6 py-4 backdrop-blur-sm text-center">
          <SectionTitle
            kicker={<span className="text-white">Notre mission</span>}
            title={<span className="text-white">L’Union de Rochefort Longvilliers</span>}
            subtitle={
              <span className="text-white">
                Favoriser le lien social, la transmission et l’accès à la culture
                et aux loisirs pour tous les habitants.
              </span>
            }
          />
        </div>
        {/* Features */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Card key={i} className="rounded-2xl bg-background/70 backdrop-blur">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                    <f.icon className="h-5 w-5 text-primary" />
                  </span>
                  {f.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {f.text}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Blasons de nos partenaires — cliquables vers leur site */}
        <div className="mt-10 grid grid-cols-3 items-start justify-items-center gap-6">
          {PARTENAIRES.map((p) => (
            <a
              key={p.nom}
              href={p.site}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-2 text-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.logo}
                alt={p.nom}
                className="h-24 w-auto object-contain drop-shadow transition-transform duration-300 group-hover:scale-105 md:h-28"
              />
              <span className="text-sm font-semibold text-white drop-shadow group-hover:underline">
                {p.nom}
              </span>
            </a>
          ))}
        </div>
      </Container>
    </section>
  )
}
