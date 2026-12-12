import { redirect } from "next/navigation"

// ancienne adresse : « Univers & sélections » est devenu « Rayons & rubriques »
export default function OldUniversesPage() {
  redirect("/admin/rayons")
}
