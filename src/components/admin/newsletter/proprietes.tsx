"use client"

// Panneau de droite de l'éditeur : réglages du bloc sélectionné, ou de la
// lettre entière quand aucun bloc n'est sélectionné.
import * as React from "react"
import { AlignCenter, AlignLeft, AlignRight, Plus, Trash2, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { TexteEnrichi } from "@/components/admin/texte-enrichi"
import { PanneauStyle } from "@/components/admin/panneau-style"
import type { Alignement, Bloc, Reseau, Theme } from "@/content/publications"
import { POLICES, RESEAUX, THEME_DEFAUT, idYoutube } from "@/lib/newsletter-rendu"
import { DISPOSITIONS, NUANCIER, changerDisposition, nomDuBloc } from "./blocs"

// ——— Champs réutilisables ———

function Ligne({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      {children}
    </div>
  )
}

export function ChampCouleur({
  label,
  valeur,
  defaut,
  onChange,
}: {
  label: string
  valeur?: string
  defaut: string // couleur utilisée si aucune n'est choisie
  onChange: (c: string | undefined) => void
}) {
  return (
    <Ligne label={label}>
      <div className="flex flex-wrap items-center gap-1">
        <input
          type="color"
          value={valeur ?? defaut}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded border border-border"
          aria-label={`${label} : couleur personnalisée`}
        />
        {NUANCIER.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            aria-label={`${label} : ${c}`}
            onClick={() => onChange(c)}
            className={`h-5 w-5 rounded-full border ${
              valeur?.toLowerCase() === c ? "ring-2 ring-primary ring-offset-1" : "border-border"
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
        {valeur && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="ml-1 text-xs text-primary hover:underline"
          >
            par défaut
          </button>
        )}
      </div>
    </Ligne>
  )
}

function ChampAlign({
  valeur,
  onChange,
  defaut = "center",
}: {
  valeur?: Alignement
  onChange: (a: Alignement) => void
  defaut?: Alignement
}) {
  const options = [
    { v: "left", icone: AlignLeft, t: "À gauche" },
    { v: "center", icone: AlignCenter, t: "Centré" },
    { v: "right", icone: AlignRight, t: "À droite" },
  ] as const
  return (
    <Ligne label="Alignement">
      <div className="flex gap-1">
        {options.map((o) => (
          <button
            key={o.v}
            type="button"
            title={o.t}
            aria-label={o.t}
            onClick={() => onChange(o.v)}
            className={`rounded-lg border p-2 ${
              (valeur ?? defaut) === o.v
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-white"
            }`}
          >
            <o.icone className="h-4 w-4" />
          </button>
        ))}
      </div>
    </Ligne>
  )
}

function ChampNombre({
  label,
  valeur,
  min,
  max,
  pas = 1,
  unite,
  onChange,
}: {
  label: string
  valeur: number
  min: number
  max: number
  pas?: number
  unite?: string
  onChange: (n: number) => void
}) {
  return (
    <Ligne label={`${label} : ${valeur}${unite ?? ""}`}>
      <input
        type="range"
        min={min}
        max={max}
        step={pas}
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--primary)]"
      />
    </Ligne>
  )
}

const selectCls = "w-full rounded-lg border border-border bg-white px-2 py-1.5 text-sm"

function ChampImage({
  src,
  onChange,
  envoyerImage,
}: {
  src: string
  onChange: (src: string) => void
  envoyerImage: (f: File) => Promise<string | null>
}) {
  const [enCours, setEnCours] = React.useState(false)
  return (
    <Ligne label="Photo">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="mb-1 max-h-36 w-full rounded-lg border border-border object-contain" />
      )}
      <Input
        type="file"
        accept="image/*"
        disabled={enCours}
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ""
          if (!f) return
          setEnCours(true)
          const url = await envoyerImage(f)
          setEnCours(false)
          if (url) onChange(url)
        }}
      />
      {enCours && <p className="text-xs text-muted-foreground">Envoi de la photo…</p>}
      <Input
        value={src}
        onChange={(e) => onChange(e.target.value)}
        placeholder="… ou adresse d'une image (https://…)"
        className="mt-1 text-xs"
      />
    </Ligne>
  )
}

// ——— Réglages d'un bloc ———

export function ProprietesBloc({
  bloc,
  onChange,
  envoyerImage,
}: {
  bloc: Bloc
  onChange: (b: Bloc) => void
  envoyerImage: (f: File) => Promise<string | null>
}) {
  // Mise à jour partielle typée selon le bloc courant
  const maj = (modif: Record<string, unknown>) => onChange({ ...bloc, ...modif } as Bloc)

  switch (bloc.type) {
    case "titre":
      return (
        <div className="space-y-3">
          <Ligne label="Texte du titre">
            <Input value={bloc.texte} onChange={(e) => maj({ texte: e.target.value })} />
          </Ligne>
          <Ligne label="Taille">
            <select
              value={bloc.niveau ?? 2}
              onChange={(e) => maj({ niveau: Number(e.target.value) })}
              className={selectCls}
            >
              <option value={1}>Grand</option>
              <option value={2}>Moyen</option>
              <option value={3}>Petit</option>
            </select>
          </Ligne>
          <Ligne label="Police">
            <select
              value={bloc.police ?? ""}
              onChange={(e) => maj({ police: e.target.value || undefined })}
              className={selectCls}
            >
              <option value="">Police du document</option>
              {POLICES.map((p) => (
                <option key={p.valeur} value={p.valeur}>
                  {p.label}
                </option>
              ))}
            </select>
          </Ligne>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={bloc.gras ?? (bloc.niveau ?? 2) === 3}
                onChange={(e) => maj({ gras: e.target.checked })}
                className="h-4 w-4"
              />
              <strong>Gras</strong>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={bloc.italique === true}
                onChange={(e) => maj({ italique: e.target.checked })}
                className="h-4 w-4"
              />
              <em>Italique</em>
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={bloc.bandeau !== false}
              onChange={(e) => maj({ bandeau: e.target.checked })}
              className="h-4 w-4"
            />
            Sur un bandeau de couleur
          </label>
          {bloc.bandeau !== false && (
            <ChampCouleur
              label="Couleur du bandeau"
              valeur={bloc.fond}
              defaut={THEME_DEFAUT.couleurPrincipale}
              onChange={(c) => maj({ fond: c })}
            />
          )}
          <ChampCouleur
            label="Couleur du texte"
            valeur={bloc.couleur}
            defaut={bloc.bandeau !== false ? "#ffffff" : THEME_DEFAUT.couleurPrincipale}
            onChange={(c) => maj({ couleur: c })}
          />
          <ChampAlign valeur={bloc.align} defaut="left" onChange={(a) => maj({ align: a })} />
        </div>
      )

    case "texte":
      return (
        <div className="space-y-3">
          <TexteEnrichi
            valeur={bloc.html ?? bloc.texte.replace(/\n/g, "<br>")}
            onChange={(html) => maj({ html })}
          />
          <PanneauStyle style={bloc.style ?? {}} onChange={(style) => maj({ style })} />
        </div>
      )

    case "image":
      return (
        <div className="space-y-3">
          <ChampImage src={bloc.src} onChange={(src) => maj({ src })} envoyerImage={envoyerImage} />
          <ChampNombre
            label="Largeur"
            valeur={bloc.largeur ?? 100}
            min={10}
            max={100}
            pas={5}
            unite=" %"
            onChange={(largeur) => maj({ largeur })}
          />
          <ChampAlign valeur={bloc.align} onChange={(a) => maj({ align: a })} />
          <ChampNombre
            label="Coins arrondis"
            valeur={bloc.arrondi ?? 0}
            min={0}
            max={40}
            unite=" px"
            onChange={(arrondi) => maj({ arrondi })}
          />
          <Ligne label="Lien au clic (facultatif)">
            <Input
              value={bloc.lien ?? ""}
              onChange={(e) => maj({ lien: e.target.value || undefined })}
              placeholder="/activites/yoga ou https://…"
            />
          </Ligne>
          <Ligne label="Légende (facultatif)">
            <Input value={bloc.legende ?? ""} onChange={(e) => maj({ legende: e.target.value })} />
          </Ligne>
          <Ligne label="Description de l'image (malvoyants, images bloquées)">
            <Input value={bloc.alt ?? ""} onChange={(e) => maj({ alt: e.target.value })} />
          </Ligne>
        </div>
      )

    case "galerie":
      return (
        <div className="space-y-3">
          {bloc.photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {bloc.photos.map((p, i) => (
                <div key={`${p}-${i}`} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p} alt="" className="h-16 w-full rounded-lg border border-border object-cover" />
                  <button
                    type="button"
                    onClick={() => maj({ photos: bloc.photos.filter((_, j) => j !== i) })}
                    aria-label="Retirer cette photo"
                    className="absolute -right-1 -top-1 rounded-full bg-white p-1 text-destructive shadow"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <Ligne label="Ajouter des photos (plusieurs à la fois possible)">
            <Input
              type="file"
              accept="image/*"
              multiple
              onChange={async (e) => {
                const fichiers = Array.from(e.target.files ?? [])
                e.target.value = ""
                const urls: string[] = []
                for (const f of fichiers) {
                  const u = await envoyerImage(f)
                  if (u) urls.push(u)
                }
                if (urls.length) maj({ photos: [...bloc.photos, ...urls] })
              }}
            />
          </Ligne>
          <Ligne label="Photos par ligne">
            <select
              value={bloc.colonnes ?? 3}
              onChange={(e) => maj({ colonnes: Number(e.target.value) })}
              className={selectCls}
            >
              <option value={2}>2</option>
              <option value={3}>3</option>
            </select>
          </Ligne>
          <Ligne label="Légende (facultatif)">
            <Input value={bloc.legende ?? ""} onChange={(e) => maj({ legende: e.target.value })} />
          </Ligne>
        </div>
      )

    case "bouton":
      return (
        <div className="space-y-3">
          <Ligne label="Texte du bouton">
            <Input value={bloc.texte} onChange={(e) => maj({ texte: e.target.value })} />
          </Ligne>
          <Ligne label="Lien">
            <Input
              value={bloc.lien}
              onChange={(e) => maj({ lien: e.target.value })}
              placeholder="/activites/yoga ou https://…"
            />
          </Ligne>
          <ChampCouleur
            label="Couleur du bouton"
            valeur={bloc.fond}
            defaut={THEME_DEFAUT.couleurPrincipale}
            onChange={(c) => maj({ fond: c })}
          />
          <ChampCouleur
            label="Couleur du texte"
            valeur={bloc.couleur}
            defaut="#ffffff"
            onChange={(c) => maj({ couleur: c })}
          />
          <ChampAlign valeur={bloc.align} onChange={(a) => maj({ align: a })} />
          <ChampNombre
            label="Coins arrondis"
            valeur={bloc.arrondi ?? 8}
            min={0}
            max={30}
            unite=" px"
            onChange={(arrondi) => maj({ arrondi })}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(bloc.pleineLargeur)}
              onChange={(e) => maj({ pleineLargeur: e.target.checked })}
              className="h-4 w-4"
            />
            Bouton sur toute la largeur
          </label>
        </div>
      )

    case "separateur":
      return (
        <div className="space-y-3">
          <Ligne label="Style du trait">
            <select
              value={bloc.style ?? "double"}
              onChange={(e) => maj({ style: e.target.value })}
              className={selectCls}
            >
              <option value="double">Double</option>
              <option value="solid">Trait plein</option>
              <option value="dashed">Tirets</option>
              <option value="dotted">Pointillés</option>
            </select>
          </Ligne>
          <ChampNombre
            label="Épaisseur"
            valeur={bloc.epaisseur ?? ((bloc.style ?? "double") === "double" ? 4 : 1)}
            min={1}
            max={12}
            unite=" px"
            onChange={(epaisseur) => maj({ epaisseur })}
          />
          <ChampCouleur
            label="Couleur"
            valeur={bloc.couleur}
            defaut="#a1887f"
            onChange={(c) => maj({ couleur: c })}
          />
        </div>
      )

    case "espaceur":
      return (
        <ChampNombre
          label="Hauteur"
          valeur={bloc.hauteur ?? 32}
          min={4}
          max={160}
          pas={4}
          unite=" px"
          onChange={(hauteur) => maj({ hauteur })}
        />
      )

    case "agenda":
      return (
        <div className="space-y-3">
          {bloc.lignes.map((l, i) => (
            <div key={i} className="space-y-1 rounded-xl border border-border bg-white p-2">
              <div className="flex items-center gap-1">
                <Input
                  value={l.date}
                  onChange={(e) =>
                    maj({ lignes: bloc.lignes.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })
                  }
                  placeholder="Date (ex. Samedi 5 septembre)"
                  className="font-semibold"
                />
                <button
                  type="button"
                  onClick={() => maj({ lignes: bloc.lignes.filter((_, j) => j !== i) })}
                  aria-label="Retirer cette date"
                  className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <Input
                value={l.texte}
                onChange={(e) =>
                  maj({ lignes: bloc.lignes.map((x, j) => (j === i ? { ...x, texte: e.target.value } : x)) })
                }
                placeholder="Événement (ex. Forum à Longvilliers)"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => maj({ lignes: [...bloc.lignes, { date: "", texte: "" }] })}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            <Plus className="h-4 w-4" /> Ajouter une date
          </button>
          <ChampCouleur
            label="Couleur des dates"
            valeur={bloc.couleurDate}
            defaut={THEME_DEFAUT.couleurPrincipale}
            onChange={(c) => maj({ couleurDate: c })}
          />
        </div>
      )

    case "video":
      return (
        <div className="space-y-3">
          <Ligne label="Adresse de la vidéo (YouTube, Vimeo…)">
            <Input
              value={bloc.url}
              onChange={(e) => maj({ url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=…"
            />
          </Ligne>
          {bloc.url && !idYoutube(bloc.url) && (
            <p className="text-xs text-muted-foreground">
              Vignette disponible pour YouTube uniquement : pour les autres sites, seul le lien
              « Regarder la vidéo » apparaîtra.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Les messageries ne lisent pas les vidéos : la lettre affiche une vignette cliquable qui
            ouvre la vidéo.
          </p>
          <Ligne label="Légende (facultatif)">
            <Input value={bloc.legende ?? ""} onChange={(e) => maj({ legende: e.target.value })} />
          </Ligne>
        </div>
      )

    case "reseaux":
      return (
        <div className="space-y-3">
          {(Object.keys(RESEAUX) as Reseau[]).map((r) => {
            const lien = bloc.liens.find((l) => l.reseau === r)
            return (
              <Ligne key={r} label={RESEAUX[r].label}>
                <Input
                  value={lien?.url ?? ""}
                  placeholder={r === "email" ? "adresse@exemple.fr" : "https://…"}
                  onChange={(e) => {
                    const autres = bloc.liens.filter((l) => l.reseau !== r)
                    const url = e.target.value
                    // On garde l'ordre d'origine des réseaux
                    const liens = (Object.keys(RESEAUX) as Reseau[])
                      .map((x) => (x === r ? { reseau: r, url } : autres.find((l) => l.reseau === x)))
                      .filter((l): l is { reseau: Reseau; url: string } => Boolean(l && l.url))
                    maj({ liens })
                  }}
                />
              </Ligne>
            )
          })}
          <p className="text-xs text-muted-foreground">Laissez vide pour ne pas afficher un réseau.</p>
          <ChampAlign valeur={bloc.align} onChange={(a) => maj({ align: a })} />
        </div>
      )

    case "qrcode":
      return (
        <div className="space-y-3">
          <Ligne label="Adresse ou texte à encoder">
            <Input value={bloc.url} onChange={(e) => maj({ url: e.target.value })} />
          </Ligne>
          <ChampNombre
            label="Taille"
            valeur={bloc.taille ?? 140}
            min={80}
            max={300}
            pas={10}
            unite=" px"
            onChange={(taille) => maj({ taille })}
          />
          <ChampAlign valeur={bloc.align} onChange={(a) => maj({ align: a })} />
          <Ligne label="Légende (facultatif)">
            <Input value={bloc.legende ?? ""} onChange={(e) => maj({ legende: e.target.value })} />
          </Ligne>
        </div>
      )

    case "colonnes":
      return (
        <div className="space-y-3">
          <Ligne label="Disposition">
            <select
              value={bloc.disposition}
              onChange={(e) =>
                onChange(changerDisposition(bloc, e.target.value as typeof bloc.disposition))
              }
              className={selectCls}
            >
              {DISPOSITIONS.map((d) => (
                <option key={d.valeur} value={d.valeur}>
                  {d.label}
                </option>
              ))}
            </select>
          </Ligne>
          <p className="text-xs text-muted-foreground">
            En réduisant le nombre de colonnes, le contenu des colonnes retirées est regroupé dans la
            dernière. Sur téléphone, les colonnes s’affichent l’une sous l’autre.
          </p>
          <Ligne label="Alignement vertical">
            <select
              value={bloc.alignVertical ?? "top"}
              onChange={(e) => maj({ alignVertical: e.target.value })}
              className={selectCls}
            >
              <option value="top">En haut</option>
              <option value="middle">Au milieu</option>
              <option value="bottom">En bas</option>
            </select>
          </Ligne>
          <ChampCouleur
            label="Couleur de fond de la section"
            valeur={bloc.fond}
            defaut="#ffffff"
            onChange={(c) => maj({ fond: c })}
          />
        </div>
      )
  }
}

// ——— Réglages de la lettre entière ———

export function ProprietesDocument({
  theme,
  onTheme,
  resume,
  onResume,
}: {
  theme: Theme
  onTheme: (t: Theme) => void
  resume: string
  onResume: (r: string) => void
}) {
  const maj = (modif: Partial<Theme>) => onTheme({ ...theme, ...modif })
  return (
    <div className="space-y-3">
      <Ligne label="Texte d’aperçu (affiché sous l’objet dans la boîte mail)">
        <Input value={resume} onChange={(e) => onResume(e.target.value)} placeholder="Les nouvelles de l’Union…" />
      </Ligne>
      <Ligne label="Police">
        <select
          value={theme.police ?? THEME_DEFAUT.police}
          onChange={(e) => maj({ police: e.target.value })}
          className={selectCls}
        >
          {POLICES.map((p) => (
            <option key={p.valeur} value={p.valeur}>
              {p.label}
            </option>
          ))}
        </select>
      </Ligne>
      <Ligne label="Largeur de la lettre">
        <select
          value={theme.largeur ?? THEME_DEFAUT.largeur}
          onChange={(e) => maj({ largeur: Number(e.target.value) })}
          className={selectCls}
        >
          <option value={600}>600 px (standard e-mail)</option>
          <option value={700}>700 px</option>
        </select>
      </Ligne>
      <ChampCouleur
        label="Couleur principale (titres, boutons)"
        valeur={theme.couleurPrincipale}
        defaut={THEME_DEFAUT.couleurPrincipale}
        onChange={(c) => maj({ couleurPrincipale: c })}
      />
      <ChampCouleur
        label="Couleur du texte"
        valeur={theme.couleurTexte}
        defaut={THEME_DEFAUT.couleurTexte}
        onChange={(c) => maj({ couleurTexte: c })}
      />
      <ChampCouleur
        label="Couleur des liens"
        valeur={theme.couleurLiens}
        defaut={THEME_DEFAUT.couleurLiens}
        onChange={(c) => maj({ couleurLiens: c })}
      />
      <ChampCouleur
        label="Fond de la lettre"
        valeur={theme.fondContenu}
        defaut={THEME_DEFAUT.fondContenu}
        onChange={(c) => maj({ fondContenu: c })}
      />
      <ChampCouleur
        label="Fond autour de la lettre"
        valeur={theme.fondPage}
        defaut={THEME_DEFAUT.fondPage}
        onChange={(c) => maj({ fondPage: c })}
      />
    </div>
  )
}

export { nomDuBloc }
