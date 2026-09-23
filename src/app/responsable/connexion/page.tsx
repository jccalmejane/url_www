"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function ConnexionResponsablePage() {
  const router = useRouter()
  const [login, setLogin] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [erreur, setErreur] = React.useState(false)
  const [enCours, setEnCours] = React.useState(false)

  async function seConnecter(e: React.FormEvent) {
    e.preventDefault()
    setEnCours(true)
    setErreur(false)
    const res = await fetch("/api/responsable/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login, password }),
    })
    setEnCours(false)
    if (res.ok) {
      router.push("/responsable")
      router.refresh()
    } else {
      setErreur(true)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="h-5 w-5 text-primary" /> Espace responsable
            d’activité
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={seConnecter} className="space-y-4">
            <Input
              placeholder="Identifiant (ex. culture)"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoFocus
              required
            />
            <Input
              type="password"
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {erreur && (
              <p className="text-sm text-destructive">
                Identifiant ou mot de passe incorrect.
              </p>
            )}
            <Button type="submit" className="w-full rounded-2xl" disabled={enCours}>
              {enCours ? "Connexion…" : "Se connecter"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
