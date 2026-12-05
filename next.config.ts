import type { NextConfig } from "next";

// Shared SVGO config — used by both the Turbopack and the webpack SVG rules
// so dev / Turbopack-build / webpack-build produce identical components.
const SVGO_CONFIG = {
  plugins: [
    { name: "removeXMLNS", active: true },
    { name: "removeXlink", active: true },
    { name: "removeUnusedNS", active: true },
    { name: "removeEditorsNSData", active: true },
    { name: "removeDoctype", active: true },
    { name: "prefixIds", active: true },
  ],
}

const nextConfig: NextConfig = {
  // `radix-ui` (and `@base-ui/react`) are barrel packages: optimizing the
  // imports rewrites them to deep imports so only what's used is bundled.
  experimental: {
    optimizePackageImports: ["radix-ui", "@base-ui/react"],
  },
  // Les contenus modifiables (data/content/*.json) sont lus à l'exécution
  // par les API : il faut les embarquer dans le bundle serveur en production.
  outputFileTracingIncludes: {
    "/**": ["./data/content/**/*"],
  },
  // Bascule automatique vers la route-relais quand le contenu est hébergé
  // dans SharePoint. Next consulte le dossier public AVANT d'appliquer les
  // réécritures (`afterFiles`) : un fichier livré avec le site est servi
  // directement, et seules les demandes qu'il ne satisfait pas — les médias
  // ajoutés depuis l'administration — arrivent au relais.
  // Sans SP_SITE (développement), aucune réécriture : rien ne change.
  async rewrites() {
    if (!process.env.SP_SITE?.trim()) return []
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/media/:chemin*", destination: "/api/media/media/:chemin*" },
        {
          source: "/documents/:chemin*",
          destination: "/api/media/documents/:chemin*",
        },
      ],
      fallback: [],
    }
  },
  turbopack: {
    rules: {
      "*.svg": {
        loaders: [
          {
            loader: "@svgr/webpack",
            options: { svgo: true, svgoConfig: SVGO_CONFIG },
          },
        ],
        as: "*.js",
      },
    },
  },
  // Webpack equivalent of the Turbopack SVG rule (active with
  // `next build --webpack`): keep the built-in file loader for `*.svg?url`
  // imports, run SVGR for everything else, exclude SVGs from the default rule.
  webpack(config) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rules = config.module.rules as any[]
    const fileLoaderRule = rules.find((rule) => rule?.test?.test?.(".svg"))
    if (fileLoaderRule) {
      rules.push({
        ...fileLoaderRule,
        test: /\.svg$/i,
        resourceQuery: /url/, // *.svg?url
      })
      rules.push({
        test: /\.svg$/i,
        issuer: fileLoaderRule.issuer,
        resourceQuery: { not: [...(fileLoaderRule.resourceQuery?.not ?? []), /url/] },
        use: [
          {
            loader: "@svgr/webpack",
            options: { svgo: true, svgoConfig: SVGO_CONFIG },
          },
        ],
      })
      fileLoaderRule.exclude = /\.svg$/i
    }
    return config
  },
};

export default nextConfig;
