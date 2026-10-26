import { notFound } from "next/navigation"

import { SERVICES_ENABLED } from "@/lib/services"

/**
 * Gate for /services and /services/[serviceId]. Service booking is phase 2 —
 * see SERVICES_ENABLED in lib/services.ts — so until it is switched on both
 * routes 404 rather than showing placeholder providers and a booking that is
 * never saved.
 */
export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  if (!SERVICES_ENABLED) notFound()
  return children
}
