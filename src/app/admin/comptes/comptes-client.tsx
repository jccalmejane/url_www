"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, KeyRound, Pencil, Plus, ShieldCheck, Trash2, Wand2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ORDRE_ROLES, ROLES, type Role } from "@/lib/roles"

export type CompteVue = {
  id: string
  nom: string
  role: Role
  email?: string
  login?: string
  aMotDePasse: boolean
  activites: string[]
  desactive: boolean
}

type ActiviteVue = { slug: string; name: string; suspendue?: boolean }

type Brouillon = {
  id?: string
  nom: string
  role: Role
  email: string
  login: string
  motDePasse: string
  activites: string[]
  desactive: boolean
}

const VIDE: Brouillon = {
  nom: "",
  role: "responsable",
  email: "",
  login: "",
  motDePasse: "",
  activites: [],
  desactive: false,
}

// Mot de passe lisible (sans caractères ambigus 0/O, 1/l…)
function genererMotDePasse(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"
  const valeurs = crypto.getRandomValues(new Uint32Array(12))
  const brut = Array.from(valeurs, (v) => alphabet[v % alphabet.length]).join("")
  return `${brut.slice(0, 4)}-${brut.slice(4, 8)}-${brut.slice(8)}`
}

export function AdminComptes({
  comptes,
  activites,
  emailsConfiguration,
  moi,
  secoursMotDePasse,
}: {
  comptes: CompteVue[]
  activites: ActiviteVue[]
  emailsConfiguration: string[]
  moi?: string
  secoursMotDePasse: boolean
}) {
  const router = useRouter()
  const [b, setB] = React.useState<Brouillon>(VIDE)
  const [enCours, setEnCours] = React.useState(false)
  const [message, setMessage] = React.useState("")
  const [mdpGenere, setMdpGenere] = React.useState(false)
  const formRef = React.useRef<HTMLDivElement>(null)
  const enEdition = comptes.find((c) => c.id === b.id)
  const nomActivite = new Map(activites.map((a) => [a.slug, a.name]))

  function maj(champ: Partial<Brouillon>) {
    setB((x) => ({ ...x, ...champ }))
  }

  function modifier(c: CompteVue) {
    setB({
      id: c.id,
      nom: c.nom,
      role: c.role,
      email: c.email ?? "",
      login: c.login ?? "",
      motDePasse: "",
      activites: c.activites,
      desactive: c.desactive,
    })
    setMdpGenere(false)
    setMessage("")
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  function annuler() {
    setB(VIDE)
    setMdpGenere(false)
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault()
    setEnCours(true)
    setMessage("")
    const res = await fetch("/api/admin/comptes", {
      method: b.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(b),
    }).catch(() => null)
    setEnCours(false)
    if (!res) {
      setMessage("❌ Le serveur ne répond pas, réessayez dans un instant.")
      return
    }
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      const transmettre =
        b.login && b.motDePasse
          ? ` Transmettez-lui : identifiant « ${b.login} », mot de passe « ${b.motDePasse} » (il ne sera plus affiché).`
          : ""
      setMessage(`✅ Compte « ${b.nom} » ${b.id ? "mis à jour" : "créé"}.${transmettre}`)
      annuler()
      router.refresh()
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  async function supprimer(c: CompteVue) {
    if (!window.confirm(`Supprimer le compte « ${c.nom} » ?\nLa personne perdra immédiatement son accès.`)) return
    const res = await fetch("/api/admin/comptes", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id }),
    }).catch(() => null)
    if (!res) {
      setMessage("❌ Le serveur ne répond pas, réessayez dans un instant.")
      return
    }
    const data = await res.json().catch(() => ({}))
    setMessage(res.ok ? `✅ Compte « ${c.nom} » supprimé.` : `❌ ${data.erreur ?? "Erreur inattendue"}`)
    if (res.ok) {
      if (b.id === c.id) annuler()
      router.refresh()
    }
  }

  const estMoi = b.id !== undefined && b.id === moi

  return (
    <div className="min-h-svh bg-muted/30 p-4 md:p-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Administration
        </Link>
        <h1 className="mb-2 text-2xl font-bold">Comptes et droits d’accès</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Chaque personne se connecte avec son compte Microsoft, ou avec un
          identifiant et un mot de passe. Un changement de niveau ou une
          désactivation prend effet immédiatement.
        </p>

        <div ref={formRef}>
          <Card className="mb-8 rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-lg">
                <span className="flex items-center gap-2">
                  {enEdition ? (
                    <>
                      <Pencil className="h-5 w-5 text-primary" /> Modifier « {enEdition.nom} »
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5 text-primary" /> Ajouter un compte
                    </>
                  )}
                </span>
                {enEdition && (
                  <Button variant="outline" size="sm" className="rounded-xl" onClick={annuler}>
                    <X className="mr-1 h-4 w-4" /> Annuler
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={enregistrer} className="space-y-5">
                <Input
                  placeholder="Nom (ex. Marie Dupont)"
                  value={b.nom}
                  onChange={(e) => maj({ nom: e.target.value })}
                  required
                />

                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Niveau d’accès</legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {ORDRE_ROLES.map((r) => (
                      <label
                        key={r}
                        className={`cursor-pointer rounded-xl border p-3 text-sm transition-colors ${
                          b.role === r ? "border-primary bg-primary/5" : "border-border bg-white"
                        } ${estMoi && r !== "super" ? "cursor-not-allowed opacity-50" : ""}`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={r}
                          checked={b.role === r}
                          disabled={estMoi && r !== "super"}
                          onChange={() => maj({ role: r })}
                          className="mr-2 accent-[var(--primary)]"
                        />
                        <span className="font-semibold">{ROLES[r].label}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {ROLES[r].detail}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {b.role === "responsable" && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">Activités gérées</legend>
                    <div className="grid max-h-60 grid-cols-1 gap-1 overflow-y-auto rounded-xl border border-border bg-white p-3 sm:grid-cols-2">
                      {activites.map((a) => (
                        <label key={a.slug} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={b.activites.includes(a.slug)}
                            onChange={(e) =>
                              maj({
                                activites: e.target.checked
                                  ? [...b.activites, a.slug]
                                  : b.activites.filter((s) => s !== a.slug),
                              })
                            }
                          />
                          {a.name}
                          {a.suspendue && (
                            <span className="text-xs text-muted-foreground">(suspendue)</span>
                          )}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                <fieldset className="space-y-3 rounded-xl border border-border p-3">
                  <legend className="px-1 text-sm font-semibold">Connexion</legend>
                  <label className="block text-sm">
                    Adresse Microsoft (bouton « Se connecter avec Microsoft »)
                    <Input
                      type="email"
                      className="mt-1"
                      placeholder="prenom.nom@…"
                      value={b.email}
                      onChange={(e) => maj({ email: e.target.value })}
                    />
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block text-sm">
                      Identifiant
                      <Input
                        className="mt-1"
                        placeholder="ex. marie.dupont"
                        autoComplete="off"
                        value={b.login}
                        onChange={(e) => maj({ login: e.target.value.toLowerCase() })}
                      />
                    </label>
                    <label className="block text-sm">
                      Mot de passe
                      <div className="mt-1 flex gap-2">
                        <Input
                          type={mdpGenere ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder={
                            enEdition?.aMotDePasse ? "inchangé si vide" : "10 caractères minimum"
                          }
                          value={b.motDePasse}
                          onChange={(e) => {
                            setMdpGenere(false)
                            maj({ motDePasse: e.target.value })
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="shrink-0 rounded-xl"
                          title="Générer un mot de passe"
                          onClick={() => {
                            setMdpGenere(true)
                            maj({ motDePasse: genererMotDePasse() })
                          }}
                        >
                          <Wand2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Renseignez l’adresse Microsoft, l’identifiant et le mot de
                    passe, ou les deux.
                  </p>
                </fieldset>

                {enEdition && !estMoi && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={b.desactive}
                      onChange={(e) => maj({ desactive: e.target.checked })}
                    />
                    Compte désactivé (la personne ne peut plus se connecter)
                  </label>
                )}

                <Button type="submit" className="w-full rounded-2xl" disabled={enCours}>
                  {enCours
                    ? "Enregistrement…"
                    : enEdition
                      ? "Enregistrer les modifications"
                      : "Créer le compte"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {message && (
          <p className="mb-6 rounded-xl border border-border bg-white p-3 text-sm font-medium">
            {message}
          </p>
        )}

        {ORDRE_ROLES.map((r) => {
          const liste = comptes.filter((c) => c.role === r)
          return (
            <div key={r} className="mb-6">
              <h2 className="mb-1 text-lg font-semibold">{ROLES[r].pluriel}</h2>
              <p className="mb-3 text-xs text-muted-foreground">{ROLES[r].detail}</p>
              <div className="space-y-2">
                {r === "super" &&
                  emailsConfiguration.map((email) => (
                    <Card key={email} className="rounded-2xl border-dashed">
                      <CardContent className="flex items-center gap-3 py-3 text-sm">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                        <span className="font-medium">{email}</span>
                        <span className="text-xs text-muted-foreground">
                          accès permanent défini dans la configuration du serveur
                          (ADMIN_ALLOWED_EMAILS)
                        </span>
                      </CardContent>
                    </Card>
                  ))}
                {r === "super" && secoursMotDePasse && (
                  <Card className="rounded-2xl border-dashed">
                    <CardContent className="flex items-center gap-3 py-3 text-sm">
                      <KeyRound className="h-4 w-4 shrink-0 text-primary" />
                      <span className="font-medium">Mot de passe commun de secours</span>
                      <span className="text-xs text-muted-foreground">
                        actif (ADMIN_PASSWORD) — identifiant laissé vide
                      </span>
                    </CardContent>
                  </Card>
                )}
                {liste.map((c) => (
                  <Card key={c.id} className={`rounded-2xl ${c.desactive ? "opacity-60" : ""}`}>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="font-medium">
                          {c.nom}
                          {c.id === moi && (
                            <span className="ml-2 rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                              vous
                            </span>
                          )}
                          {c.desactive && (
                            <span className="ml-2 rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                              désactivé
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {[
                            c.email && `Microsoft : ${c.email}`,
                            c.login && `identifiant : ${c.login}${c.aMotDePasse ? "" : " (sans mot de passe)"}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                        {c.role === "responsable" && (
                          <div className="mt-1 text-xs">
                            {c.activites.map((s) => nomActivite.get(s) ?? s).join(", ")}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          onClick={() => modifier(c)}
                        >
                          <Pencil className="mr-1 h-4 w-4" /> Modifier
                        </Button>
                        {c.id !== moi && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-xl text-destructive hover:bg-destructive/10"
                            onClick={() => supprimer(c)}
                          >
                            <Trash2 className="mr-1 h-4 w-4" /> Supprimer
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {liste.length === 0 && !(r === "super" && (emailsConfiguration.length || secoursMotDePasse)) && (
                  <p className="text-sm text-muted-foreground">Aucun compte.</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
