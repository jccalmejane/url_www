import Header from "@/components/header"
import EventsTicker from "@/components/events-ticker"
import Hero from "@/components/hero"
import UnionSection from "@/components/union-section"
import Activities from "@/components/activities"
import EventsSection from "@/components/events-section"
import Gallery from "@/components/gallery"
import AdhesionDon from "@/components/adhesion-don"
import Contact from "@/components/contact"
import Footer from "@/components/footer"
import { lireThemes } from "@/content/themes"

// Le contenu est relu à chaque requête (au plus une fois par minute) : une
// modification faite dans l'administration apparaît ici sans redéploiement.
export const revalidate = 60

export default async function Home() {
  const themes = await lireThemes()


  return (
    <div id="top" className="min-h-screen text-foreground splash-bg splash-bg--accueil">
      <Header />
      <EventsTicker />
      <Hero />
      <UnionSection />
      <Activities themes={themes} />
      <EventsSection />
      <Gallery />
      <AdhesionDon />
      <Contact />
      <Footer />
    </div>
  )
}
