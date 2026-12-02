// QR code en image PNG, utilisé par le bloc « QR code » des publications.
// Public (les e-mails des adhérents chargent l'image depuis le site) :
// GET /api/qrcode?d=<texte ou adresse à encoder>
import type { NextRequest } from "next/server"
import QRCode from "qrcode"

export async function GET(request: NextRequest) {
  const donnee = request.nextUrl.searchParams.get("d") ?? ""
  if (!donnee || donnee.length > 1000) {
    return new Response("Paramètre d manquant ou trop long", { status: 400 })
  }
  const png = await QRCode.toBuffer(donnee, { type: "png", width: 600, margin: 1 })
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
