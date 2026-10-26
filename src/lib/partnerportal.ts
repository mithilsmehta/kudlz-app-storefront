/**
 * Partner Portal configuration and URL resolution utilities.
 * Follows project standards similar to lib/api.ts and lib/config.ts.
 */

export const PARTNER_PORTAL_URL: string = 
  typeof window !== 'undefined' 
    ? (process.env.NEXT_PUBLIC_PARTNER_PORTAL_URL || 'http://localhost:8002')
    : (process.env.NEXT_PUBLIC_PARTNER_PORTAL_URL || 'http://localhost:8002');

export const partnerPortalConfig = {
  baseUrl: PARTNER_PORTAL_URL,
  loginUrl: `${PARTNER_PORTAL_URL}/login`,
  registerUrl: `${PARTNER_PORTAL_URL}/register`,
};