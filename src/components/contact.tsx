import { Mail, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container, SectionTitle } from "@/components/primitives"

export default function Contact() {
  return (
    <section id="contact" className="border-t border-border bg-muted/30 py-16 md:py-24">
      <Container>
        <SectionTitle
          kicker="Écrivez-nous"
          title="Contact"
          subtitle="Une question sur une activité ? Besoin d’informations ?"
        />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-5 w-5 shrink-0 text-primary" />
              <a
                href="mailto:secretariat@union-rochefort-longvilliers.com"
                className="hover:underline"
              >
                secretariat@union-rochefort-longvilliers.com
              </a>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> Union
              — Mairie de Rochefort, Place des Halles, 78730
              Rochefort-en-Yvelines
            </div>
            <p className="text-sm text-muted-foreground">
              Suivez nos actualités sur le site et la newsletter.
            </p>
          </div>
          <Card className="rounded-2xl lg:col-span-2">
            <CardHeader>
              <CardTitle>Envoyer un message</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input placeholder="Nom" required />
                <Input placeholder="Email" type="email" required />
                <Textarea
                  placeholder="Votre message"
                  className="md:col-span-2"
                  rows={5}
                  required
                />
                <Button className="rounded-2xl md:col-span-2" type="button">
                  Envoyer
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </Container>
    </section>
  )
}
