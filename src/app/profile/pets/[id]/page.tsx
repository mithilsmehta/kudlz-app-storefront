"use client"

/**
 * One pet's passport: health records, care and reminders. Same account frame
 * as /profile/pets; the dashboard does its own loading and "not your pet" state.
 */

import { useParams } from "next/navigation"

import { useRequireAuth } from "@/lib/useRequireAuth"
import ProfilePage from "@/components/profile-design/Profile"
import Spinner from "@/components/Spinner"
import PetPassportDashboard from "@/components/passport/PetPassportDashboard"

export default function PetPassportPage() {
  const { isReady } = useRequireAuth()
  const { id } = useParams<{ id: string }>()

  return (
    <ProfilePage accountSection={{
      title: "Pet passport",
      description: "Health records, vaccinations, food, grooming and reminders in one place.",
      content: isReady && id
        ? <PetPassportDashboard petId={id} />
        : <div className="pf-section-loading"><Spinner label="Loading passport" /></div>,
    }} />
  )
}
