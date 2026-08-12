"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"

export function DeconnexionBouton() {
  const router = useRouter()
  return (
    <Button
      variant="outline"
      size="sm"
      className="rounded-xl"
      onClick={async () => {
        await fetch("/api/admin/logout", { method: "POST" })
        router.push("/admin/connexion")
        router.refresh()
      }}
    >
      <LogOut className="mr-1 h-4 w-4" /> Se déconnecter
    </Button>
  )
}
