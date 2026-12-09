"use client"

// Éditeur de publications (lettres d'information) par blocs, façon outil
// d'e-mailing : palette à gauche, lettre au centre (cliquer pour
// sélectionner, glisser pour déplacer), réglages à droite.
import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ClipboardCopy,
  Copy,
  Download,
  FileDown,
  LayoutTemplate,
  Monitor,
  Pencil,
  Plus,
  Redo2,
  Save,
  Settings2,
  Smartphone,
  Trash2,
  Undo2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import type { Bloc, Publication, Theme } from "@/content/publications"
import { emailHtml, themeComplet } from "@/lib/newsletter-rendu"
import { Canevas, type Glisse } from "@/components/admin/newsletter/canevas"
import { ProprietesBloc, ProprietesDocument } from "@/components/admin/newsletter/proprietes"
import {
  BLOCS_CONTENU,
  MISES_EN_PAGE,
  deplacer,
  dupliquer,
  inserer,
  lire,
  modeleLettre,
  nomDuBloc,
  remplacer,
  retirer,
  type Position,
} from "@/components/admin/newsletter/blocs"

// ——— Historique (annuler / rétablir) ———

type Doc = { blocs: Bloc[]; theme: Theme; resume: string }
type Historique = { passe: Doc[]; present: Doc; futur: Doc[] }

function useHistorique(initial: Doc) {
  const [h, setH] = React.useState<Historique>({ passe: [], present: initial, futur: [] })
  // Les frappes successives dans un même champ forment une seule étape
  const dernier = React.useRef<{ cle: string; t: number } | null>(null)

  const modifier = React.useCallback((suivant: Doc, cle?: string) => {
    const maintenant = Date.now()
    const fusion = Boolean(cle && dernier.current?.cle === cle && maintenant - dernier.current.t < 1000)
    dernier.current = cle ? { cle, t: maintenant } : null
    setH((e) => ({
      passe: fusion ? e.passe : [...e.passe.slice(-99), e.present],
      present: suivant,
      futur: [],
    }))
  }, [])

  const annuler = React.useCallback(() => {
    dernier.current = null
    setH((e) =>
      e.passe.length
        ? { passe: e.passe.slice(0, -1), present: e.passe[e.passe.length - 1], futur: [e.present, ...e.futur] }
        : e
    )
  }, [])

  const retablir = React.useCallback(() => {
    dernier.current = null
    setH((e) =>
      e.futur.length ? { passe: [...e.passe, e.present], present: e.futur[0], futur: e.futur.slice(1) } : e
    )
  }, [])

  return { doc: h.present, modifier, annuler, retablir, peutAnnuler: h.passe.length > 0, peutRetablir: h.futur.length > 0 }
}

function cleDe(p: Position): string {
  return p.conteneur ? `${p.conteneur.bloc}.${p.conteneur.col}.${p.index}` : `${p.index}`
}

type Vue = "edition" | "bureau" | "mobile"

export function EditeurPublication({
  publications,
  initiale,
  depart,
  origine,
  activites,
  activiteObligatoire,
}: {
  publications: Publication[]
  initiale?: Publication // publication existante à modifier
  depart?: Partial<Publication> // contenu de départ d'une nouvelle (modèle, copie)
  origine: string // adresse publique du site, pour les liens et images de l'e-mail
  activites: { slug: string; name: string }[] // activités auxquelles rattacher
  activiteObligatoire: boolean // vrai pour un responsable d'activité
}) {
  const router = useRouter()
  const source = initiale ?? depart
  const [titre, setTitre] = React.useState(source?.titre ?? "")
  const [date, setDate] = React.useState(source?.date ?? "")
  const [publiee, setPubliee] = React.useState(initiale?.publiee ?? false)
  const [activite, setActivite] = React.useState(
    source?.activite ?? (activiteObligatoire && activites.length === 1 ? activites[0].slug : "")
  )
  const { doc, modifier, annuler, retablir, peutAnnuler, peutRetablir } = useHistorique({
    blocs: source?.blocs ?? [],
    theme: source?.theme ?? {},
    resume: source?.resume ?? "",
  })
  const [selection, setSelection] = React.useState<Position | null>(null)
  const [cible, setCible] = React.useState<Position | null>(null)
  const [glisse, setGlisse] = React.useState<Glisse>(null)
  const [vue, setVue] = React.useState<Vue>("edition")
  const [message, setMessage] = React.useState("")
  const [enCours, setEnCours] = React.useState(false)
  const [modifie, setModifie] = React.useState(Boolean(depart))

  const t = themeComplet(doc.theme)
  const blocChoisi = lire(doc.blocs, selection)

  function changer(suivant: Doc, cle?: string) {
    modifier(suivant, cle)
    setModifie(true)
  }
  const changerBlocs = (blocs: Bloc[], cle?: string) => changer({ ...doc, blocs }, cle)

  function choisir(p: Position | null) {
    setSelection(p)
    setCible(null)
  }

  // ——— Opérations sur les blocs ———

  function ajouter(neuf: Bloc) {
    let p: Position = selection
      ? { conteneur: selection.conteneur, index: selection.index + 1 }
      : (cible ?? { conteneur: null, index: doc.blocs.length })
    // Une section en colonnes s'ajoute toujours au premier niveau
    if (neuf.type === "colonnes" && p.conteneur !== null) p = { conteneur: null, index: p.conteneur.bloc + 1 }
    const r = inserer(doc.blocs, p, neuf)
    if (!r) return
    changerBlocs(r)
    choisir(p)
  }

  function deposer(vers: Position) {
    const g = glisse
    setGlisse(null)
    if (!g) return
    if (g.type === "nouveau") {
      const r = inserer(doc.blocs, vers, g.neuf())
      if (r) {
        changerBlocs(r)
        choisir(vers)
      }
      return
    }
    const r = deplacer(doc.blocs, g.de, vers)
    if (r) {
      changerBlocs(r.blocs)
      choisir(r.position)
    }
  }

  function bouger(p: Position, sens: -1 | 1) {
    const r = deplacer(doc.blocs, p, { conteneur: p.conteneur, index: sens === -1 ? p.index - 1 : p.index + 2 })
    if (r) {
      changerBlocs(r.blocs)
      choisir(r.position)
    }
  }

  function copier(p: Position) {
    const r = dupliquer(doc.blocs, p)
    if (r) {
      changerBlocs(r.blocs)
      choisir(r.position)
    }
  }

  function supprimer(p: Position) {
    changerBlocs(retirer(doc.blocs, p))
    choisir(null)
  }

  function majBloc(b: Bloc) {
    if (!selection) return
    // Seules les frappes dans un même champ du même bloc forment une seule
    // étape d'annulation (changer la couleur après le texte = 2 étapes).
    const ancien = (lire(doc.blocs, selection) ?? {}) as Record<string, unknown>
    const nouveau = b as Record<string, unknown>
    const champs = Object.keys({ ...ancien, ...nouveau })
      .filter((k) => JSON.stringify(ancien[k]) !== JSON.stringify(nouveau[k]))
      .join(",")
    changerBlocs(remplacer(doc.blocs, selection, b), `bloc:${cleDe(selection)}:${champs}`)
  }

  function partirDuModele() {
    if (doc.blocs.length && !window.confirm("Remplacer le contenu actuel par le modèle « Lettre d’information » ?"))
      return
    const m = modeleLettre()
    changer({ blocs: m.blocs, theme: m.theme ?? {}, resume: m.resume ?? "" })
    if (!titre) setTitre(m.titre)
    choisir(null)
  }

  // Raccourcis clavier (hors saisie de texte)
  React.useEffect(() => {
    function auClavier(e: KeyboardEvent) {
      const el = e.target as HTMLElement
      if (el.closest("input, textarea, select, [contenteditable='true']")) return
      const ctrl = e.ctrlKey || e.metaKey
      if (ctrl && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault()
        annuler()
      } else if (ctrl && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault()
        retablir()
      } else if (e.key === "Escape") {
        choisir(null)
      } else if (selection && (e.key === "Delete" || e.key === "Backspace")) {
        e.preventDefault()
        supprimer(selection)
      } else if (selection && ctrl && e.key.toLowerCase() === "d") {
        e.preventDefault()
        copier(selection)
      }
    }
    window.addEventListener("keydown", auClavier)
    return () => window.removeEventListener("keydown", auClavier)
  })

  // Avertit avant de quitter la page avec des modifications non enregistrées
  React.useEffect(() => {
    if (!modifie) return
    const avertir = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", avertir)
    return () => window.removeEventListener("beforeunload", avertir)
  }, [modifie])

  // ——— Téléversement, enregistrement, export ———

  async function envoyerImage(fichier: File): Promise<string | null> {
    const fd = new FormData()
    fd.set("photo", fichier)
    const res = await fetch("/api/admin/publications/image", { method: "POST", body: fd })
    const data = await res.json().catch(() => ({}))
    if (res.ok) return data.url as string
    setMessage(`❌ ${data.erreur ?? "Téléversement impossible"}`)
    return null
  }

  async function enregistrer() {
    if (!titre.trim()) {
      setMessage("❌ Donnez un titre à votre publication.")
      return
    }
    if (activiteObligatoire && !activite) {
      setMessage("❌ Choisissez l’activité à laquelle rattacher ce compte rendu.")
      return
    }
    setEnCours(true)
    setMessage("")
    const res = await fetch("/api/admin/publications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: initiale?.slug,
        titre,
        date,
        publiee,
        blocs: doc.blocs,
        theme: doc.theme,
        resume: doc.resume,
        activite,
      }),
    })
    setEnCours(false)
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setModifie(false)
      setMessage(
        publiee
          ? "✅ Publication enregistrée et en ligne."
          : "✅ Brouillon enregistré (pas encore visible du public)."
      )
      router.refresh()
      if (!initiale) router.push(`/admin/publications?slug=${data.slug}`)
    } else {
      setMessage(`❌ ${data.erreur ?? "Erreur inattendue"}`)
    }
  }

  const pourEmail = (o: string) =>
    emailHtml({ slug: initiale?.slug ?? "", titre: titre || "Lettre d'information", ...doc }, o)

  async function copierHtml() {
    try {
      await navigator.clipboard.writeText(pourEmail(origine))
      setMessage("✅ HTML de l’e-mail copié : collez-le dans votre outil d’envoi (option « code HTML »).")
    } catch {
      setMessage("❌ Copie impossible : utilisez plutôt « Télécharger ».")
    }
  }

  function telechargerHtml() {
    const blob = new Blob([pourEmail(origine)], { type: "text/html;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `${initiale?.slug || "lettre"}.html`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  /**
   * PDF de la lettre, par l'impression du navigateur.
   *
   * On imprime exactement le HTML de l'e-mail : c'est ce que les adhérents
   * reçoivent, donc l'archive leur est familière. Le texte reste du vrai
   * texte — sélectionnable, cherchable, lisible par un lecteur d'écran —
   * ce qu'une capture d'image ne donnerait pas.
   *
   * Passage par un cadre caché plutôt qu'une fenêtre : les bloqueurs de
   * fenêtres surgissantes font échouer `window.open` une fois sur deux, sans
   * rien dire à l'utilisateur.
   */
  function telechargerPdf() {
    // @page : marges de la feuille. Le reste est déjà en style en ligne.
    // Le <title> de l'e-mail est conservé : c'est lui que le navigateur
    // propose comme nom de fichier, et c'est le titre de la lettre.
    const html = pourEmail(origine).replace(
      "</head>",
      `<style>
         @page { size: A4; margin: 12mm 10mm; }
         @media print {
           body { background: #ffffff !important; }
           /* Évite qu'un bloc soit coupé en deux entre deux pages */
           table, tr, td, img, h1, h2, h3 { page-break-inside: avoid; }
         }
       </style>
       </head>`
    )

    const cadre = document.createElement("iframe")
    cadre.setAttribute("aria-hidden", "true")
    cadre.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"
    cadre.onload = () => {
      const f = cadre.contentWindow
      if (!f) return
      f.focus()
      f.print()
      // On laisse le temps à la boîte d'impression de s'ouvrir avant de
      // retirer le cadre : la détruire trop tôt annule l'impression.
      setTimeout(() => cadre.remove(), 60_000)
    }
    document.body.appendChild(cadre)
    cadre.srcdoc = html
    setMessage(
      "🖨️ Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF » comme destination."
    )
  }

  async function supprimerPublication(p: Publication) {
    if (!window.confirm(`Supprimer définitivement « ${p.titre} » ?`)) return
    const res = await fetch("/api/admin/publications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: p.slug }),
    })
    if (res.ok) {
      router.push("/admin/publications")
      router.refresh()
    }
  }

  const origineLocale = /localhost|127\.0\.0\.1/.test(origine)
  const ongletCls = (actif: boolean) =>
    `inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium ${
      actif ? "bg-white text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
    }`

  return (
    <div className="min-h-svh bg-muted/30 p-3 md:p-5">
      <div className="mx-auto max-w-[1500px]">
        {/* Barre d'actions */}
        <div className="sticky top-0 z-30 -mx-3 mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/80 px-3 py-2 backdrop-blur md:-mx-5 md:px-5">
          <div className="flex items-center gap-3">
            {/* Un responsable d'activité revient à son espace, pas à
                l'administration générale, où il n'a rien à faire. */}
            <Link
              href={activiteObligatoire ? "/responsable" : "/admin"}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />{" "}
              {activiteObligatoire ? "Mon espace" : "Administration"}
            </Link>
            <span className="flex gap-1">
              <Button variant="outline" size="sm" className="rounded-xl" onClick={annuler} disabled={!peutAnnuler} title="Annuler (Ctrl+Z)">
                <Undo2 className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="rounded-xl" onClick={retablir} disabled={!peutRetablir} title="Rétablir (Ctrl+Y)">
                <Redo2 className="h-4 w-4" />
              </Button>
            </span>
          </div>

          <div className="flex rounded-xl bg-muted p-1">
            <button type="button" className={ongletCls(vue === "edition")} onClick={() => setVue("edition")}>
              <Pencil className="h-4 w-4" /> Édition
            </button>
            <button type="button" className={ongletCls(vue === "bureau")} onClick={() => setVue("bureau")}>
              <Monitor className="h-4 w-4" /> E-mail ordinateur
            </button>
            <button type="button" className={ongletCls(vue === "mobile")} onClick={() => setVue("mobile")}>
              <Smartphone className="h-4 w-4" /> E-mail mobile
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="rounded-xl" onClick={copierHtml} title="Copier le HTML de l’e-mail">
              <ClipboardCopy className="mr-1 h-4 w-4" /> Copier le HTML
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl" onClick={telechargerHtml} title="Télécharger le fichier HTML de l’e-mail">
              <Download className="mr-1 h-4 w-4" /> Télécharger
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={telechargerPdf}
              title="Enregistrer la lettre en PDF, telle qu’elle part par e-mail"
            >
              <FileDown className="mr-1 h-4 w-4" /> PDF
            </Button>
            <Button size="sm" className="rounded-xl" onClick={enregistrer} disabled={enCours}>
              <Save className="mr-1 h-4 w-4" />
              {enCours ? "Enregistrement…" : modifie ? "Enregistrer •" : "Enregistrer"}
            </Button>
          </div>
        </div>

        {message && <p className="mb-3 text-sm font-medium">{message}</p>}

        {/* En-tête de la publication */}
        <Card className="mb-4 rounded-2xl">
          <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_200px_auto] sm:items-center">
            <Input
              value={titre}
              onChange={(e) => {
                setTitre(e.target.value)
                setModifie(true)
              }}
              placeholder="Titre de la publication (= objet de l’e-mail)"
              className="text-lg font-semibold"
            />
            <Input
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                setModifie(true)
              }}
              placeholder="Date (ex. Septembre 2026)"
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={publiee}
                onChange={(e) => {
                  setPubliee(e.target.checked)
                  setModifie(true)
                }}
                className="h-4 w-4"
              />
              Publier sur le site
            </label>
            {/* Rattachement : une publication rattachée à une activité
                s'affiche sur la page de cette activité. Obligatoire pour un
                responsable, facultatif pour un administrateur de contenu. */}
            <label className="text-sm font-medium sm:col-span-3">
              Activité concernée{" "}
              <span className="font-normal text-muted-foreground">
                {activiteObligatoire
                  ? "— votre compte rendu s’affichera sur sa page"
                  : "— facultatif : pour un compte rendu de sortie"}
              </span>
              <select
                value={activite}
                onChange={(e) => {
                  setActivite(e.target.value)
                  setModifie(true)
                }}
                className="mt-1 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm"
              >
                <option value="">
                  {activiteObligatoire ? "Choisir l’activité…" : "Aucune — publication générale"}
                </option>
                {activites.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </CardContent>
        </Card>

        {vue === "edition" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[190px_minmax(0,1fr)_340px]">
            {/* Palette */}
            <aside className="lg:sticky lg:top-16 lg:self-start">
              <Card className="rounded-2xl">
                <CardContent className="space-y-3 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contenus</p>
                  <div className="grid grid-cols-4 gap-1.5 lg:grid-cols-2">
                    {Object.values(BLOCS_CONTENU).map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", "nouveau")
                          setGlisse({ type: "nouveau", neuf: p.neuf })
                        }}
                        onDragEnd={() => setGlisse(null)}
                        onClick={() => ajouter(p.neuf())}
                        className="flex cursor-grab flex-col items-center gap-1 rounded-xl border border-border bg-white p-2 text-[11px] font-medium transition-colors hover:border-primary hover:text-primary"
                      >
                        <p.icone className="h-4 w-4" />
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mises en page</p>
                  <div className="grid grid-cols-4 gap-1.5 lg:grid-cols-2">
                    {MISES_EN_PAGE.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", "nouveau")
                          setGlisse({ type: "nouveau", neuf: p.neuf })
                        }}
                        onDragEnd={() => setGlisse(null)}
                        onClick={() => ajouter(p.neuf())}
                        className="flex cursor-grab flex-col items-center gap-1 rounded-xl border border-border bg-white p-2 text-center text-[11px] font-medium transition-colors hover:border-primary hover:text-primary"
                      >
                        <p.icone className="h-4 w-4" />
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={partirDuModele}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/50 p-2 text-xs font-medium text-primary hover:bg-primary/5"
                  >
                    <LayoutTemplate className="h-4 w-4" /> Modèle « Lettre »
                  </button>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    Cliquez pour ajouter sous l’élément sélectionné, ou glissez à l’endroit voulu.
                  </p>
                </CardContent>
              </Card>
            </aside>

            {/* Lettre */}
            <main className="min-w-0">
              <Canevas
                blocs={doc.blocs}
                t={t}
                selection={selection}
                cible={cible}
                glisse={glisse}
                setGlisse={setGlisse}
                onSelection={choisir}
                onCible={(p) => {
                  setSelection(null)
                  setCible(p)
                }}
                onDeposer={deposer}
                onMonter={(p) => bouger(p, -1)}
                onDescendre={(p) => bouger(p, 1)}
                onDupliquer={copier}
                onSupprimer={supprimer}
              />
            </main>

            {/* Réglages */}
            <aside className="lg:sticky lg:top-16 lg:max-h-[calc(100svh-5rem)] lg:self-start lg:overflow-y-auto">
              <Card className="rounded-2xl">
                <CardContent className="p-4">
                  {blocChoisi && selection ? (
                    <>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <p className="font-semibold">{nomDuBloc(blocChoisi)}</p>
                        <span className="flex gap-1">
                          <button type="button" onClick={() => copier(selection)} title="Dupliquer" aria-label="Dupliquer" className="rounded-lg border border-border p-1.5 hover:bg-muted">
                            <Copy className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => supprimer(selection)} title="Supprimer" aria-label="Supprimer" className="rounded-lg border border-border p-1.5 text-destructive hover:bg-destructive/10">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </span>
                      </div>
                      <ProprietesBloc
                        key={cleDe(selection)}
                        bloc={blocChoisi}
                        onChange={majBloc}
                        envoyerImage={envoyerImage}
                      />
                      <button
                        type="button"
                        onClick={() => choisir(null)}
                        className="mt-4 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <Settings2 className="h-3.5 w-3.5" /> Réglages de la lettre
                      </button>
                    </>
                  ) : cible ? (
                    <p className="text-sm text-muted-foreground">
                      Colonne vide sélectionnée : cliquez sur un élément de la palette de gauche pour
                      l’y ajouter.
                    </p>
                  ) : (
                    <>
                      <p className="mb-1 flex items-center gap-1.5 font-semibold">
                        <Settings2 className="h-4 w-4" /> Réglages de la lettre
                      </p>
                      <p className="mb-3 text-xs text-muted-foreground">
                        Cliquez sur un élément de la lettre pour le modifier.
                      </p>
                      <ProprietesDocument
                        theme={doc.theme}
                        onTheme={(theme) =>
                          changer(
                            { ...doc, theme },
                            `theme:${Object.keys(theme)
                              .filter((k) => theme[k as keyof Theme] !== doc.theme[k as keyof Theme])
                              .join(",")}`
                          )
                        }
                        resume={doc.resume}
                        onResume={(resume) => changer({ ...doc, resume }, "resume")}
                      />
                    </>
                  )}
                </CardContent>
              </Card>
            </aside>
          </div>
        ) : (
          <ApercuEmail html={pourEmail("")} mobile={vue === "mobile"} avertissement={origineLocale} />
        )}

        {/* Publications existantes */}
        <div className="mx-auto mt-8 max-w-3xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Mes publications ({publications.length})</h2>
            <span className="flex gap-2">
              <Link
                href={
                  activiteObligatoire
                    ? `/admin/publications?modele=compte-rendu&activite=${encodeURIComponent(activite || activites[0]?.slug || "")}`
                    : "/admin/publications?modele=lettre"
                }
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-muted"
              >
                <LayoutTemplate className="h-4 w-4" />{" "}
                {activiteObligatoire ? "Nouveau compte rendu" : "Nouvelle lettre (modèle)"}
              </Link>
              <Link
                href="/admin/publications?nouveau=1"
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-muted"
              >
                <Plus className="h-4 w-4" /> Page vierge
              </Link>
            </span>
          </div>
          <div className="space-y-2">
            {publications.map((p) => (
              <div
                key={p.slug}
                className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-3 ${
                  p.slug === initiale?.slug ? "border-primary" : "border-border"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {p.titre}{" "}
                    {!p.publiee && (
                      <span className="ml-1 rounded-lg bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                        brouillon
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">{p.date}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/admin/publications?slug=${p.slug}`}
                    className="rounded-xl border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                  >
                    Modifier
                  </Link>
                  <Link
                    href={`/admin/publications?copie=${p.slug}`}
                    title="Créer une nouvelle publication à partir de celle-ci"
                    className="rounded-xl border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                  >
                    Dupliquer
                  </Link>
                  {p.publiee && (
                    <Link
                      href={`/publications/${p.slug}`}
                      target="_blank"
                      className="rounded-xl border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                    >
                      Voir
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => supprimerPublication(p)}
                    aria-label="Supprimer"
                    className="rounded-xl border border-border p-1.5 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {publications.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune publication enregistrée.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Aperçu de l'e-mail exactement tel qu'il sera envoyé, dans un cadre isolé
function ApercuEmail({ html, mobile, avertissement }: { html: string; mobile: boolean; avertissement: boolean }) {
  const cadre = React.useRef<HTMLIFrameElement>(null)
  const [hauteur, setHauteur] = React.useState(800)
  function ajuster() {
    const d = cadre.current?.contentDocument
    if (d) setHauteur(Math.max(400, d.documentElement.scrollHeight + 20))
  }
  return (
    <div className="space-y-2">
      <p className="text-center text-xs text-muted-foreground">
        Aperçu de l’e-mail tel que le recevront les adhérents
        {mobile ? " sur un téléphone (375 px)" : " sur un ordinateur"}.
        {avertissement &&
          " ⚠️ Le site tourne en local : dans le HTML exporté, les images pointent vers l’adresse locale. Exportez depuis le site en ligne."}
      </p>
      <div className="flex justify-center">
        <iframe
          ref={cadre}
          title="Aperçu de l’e-mail"
          srcDoc={html}
          sandbox="allow-same-origin allow-popups"
          onLoad={ajuster}
          className="rounded-2xl border border-border bg-white shadow-sm"
          style={{ width: mobile ? 375 : "100%", maxWidth: mobile ? 375 : 900, height: hauteur }}
        />
      </div>
    </div>
  )
}
