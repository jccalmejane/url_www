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

export default function Home() {
  return (
    <div id="top" className="min-h-screen text-foreground splash-bg splash-bg--accueil">
      <Header />
      <EventsTicker />
      <Hero />
      <UnionSection />
      <Activities />
      <EventsSection />
      <Gallery />
      <AdhesionDon />
      <Contact />
      <Footer />
    </div>
  )
}
