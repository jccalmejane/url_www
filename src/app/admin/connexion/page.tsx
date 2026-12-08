"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { KeyRound, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const ERREURS_MS: Record<string, string> = {
  nonautorise:
    "Ce compte Microsoft n'a pas d'accès au site : demandez-le à un super-administrateur.",
  jeton:
    "Microsoft a refusé la connexion (le secret de l'application a peut-être expiré).",
  etat: "La connexion a expiré, réessayez.",
  profil: "Impossible de lire votre profil Microsoft, réessayez.",
  config: "La connexion Microsoft n'est pas configurée.",
}

function Formulaire() {
  const router = useRouter()
  const params = useSearchParams()
  const erreurMs = params.get("erreur")
  const [login, setLogin] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [erreur, setErreur] = React.useState(false)
  const [enCours, setEnCours] = React.useState(false)

  async function seConnecter(e: React.FormEvent) {
    e.preventDefault()
    setEnCours(true)
    setErreur(false)
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login, password }),
    })
    setEnCours(false)
    if (res.ok) {
      const data = await res.json().catch(() => ({}))
      router.push(data.destination ?? "/admin")
      router.refresh()
    } else {
      setErreur(true)
    }
  }

  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-primary" /> Espace administrateurs
        </CardTitle>
      </CardHeader>
      {/* La connexion Microsoft vient en premier et en bouton plein : c'est la
          voie recommandée, celle qui ne demande rien à retenir. L'identifiant
          et le mot de passe suivent, pour les comptes sans adresse Microsoft.
          Aucune mention de l'accès de secours ici : il ne se devine pas. */}
      <CardContent className="space-y-4">
        <Button asChild className="h-11 w-full rounded-2xl">
          <a href="/api/admin/ms-login" className="inline-flex items-center gap-2">
            {/* Logo Microsoft (4 carrés) */}
            <svg viewBox="0 0 21 21" className="h-4 w-4" aria-hidden="true">
              <rect x="1" y="1" width="9" height="9" fill="#f25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
              <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
              <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
            </svg>
            Se connecter avec Microsoft
          </a>
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Recommandé : rien à retenir, c&apos;est votre compte Microsoft habituel.
        </p>
        {erreurMs && (
          <p className="text-sm text-destructive">
            {ERREURS_MS[erreurMs] ?? "La connexion Microsoft a échoué, réessayez."}
          </p>
        )}

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">ou</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={seConnecter} className="space-y-3">
          <Input
            placeholder="Identifiant"
            autoComplete="username"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Mot de passe"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {erreur && (
            <p className="text-sm text-destructive">
              Identifiant ou mot de passe incorrect, réessayez.
            </p>
          )}
          <Button
            type="submit"
            variant="outline"
            className="w-full rounded-2xl"
            disabled={enCours}
          >
            <KeyRound className="mr-1 h-4 w-4" />
            {enCours ? "Connexion…" : "Se connecter"}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground">
          Identifiant et mot de passe oubliés ? Demandez-les à un
          super-administrateur, qui vous en remettra de nouveaux.
        </p>
      </CardContent>
    </Card>
  )
}

export default function ConnexionPage() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/30 p-4">
      <React.Suspense fallback={null}>
        <Formulaire />
      </React.Suspense>
    </div>
  )
}
