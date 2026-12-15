import { NextResponse } from "next/server"

/**
 * Apple's universal-links file. iOS downloads it (through Apple's CDN) when
 * the KUDLZ app is installed, and from then on opens matching kudlz.pet links
 * in the app instead of Safari. The app's side is `ios.associatedDomains` in
 * apps/mobile-ios/app.json; both must name the same team + bundle id.
 *
 * Only /reset-password is claimed, so the "Reset your password" email opens
 * the app's reset screen. Every other kudlz.pet link keeps opening the
 * website. Add paths here only for screens the iOS app has.
 *
 * Served from a route rather than public/ so the Content-Type is JSON, which
 * is what Apple expects for a file with no extension.
 */
const APP_ID = "DYLRP424KA.pet.kudlz.app"

export const dynamic = "force-static"

export function GET() {
  return NextResponse.json({
    applinks: {
      details: [
        {
          appIDs: [APP_ID],
          components: [{ "/": "/reset-password", comment: "Password reset email link" }],
        },
      ],
    },
  })
}
