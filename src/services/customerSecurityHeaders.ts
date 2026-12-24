/**
 * The public customer app uses inline boot scripts, map tiles, Firebase
 * sign-in popups and QR camera access. Enforce the narrow compatible baseline
 * rather than installing an untested default CSP/COOP policy.
 * Mirror the production values in vercel.json for the static deployment.
 */
export const customerProductionHeaders = Object.freeze({
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Content-Security-Policy": "base-uri 'self'; object-src 'none'; frame-ancestors 'self'",
});
type HeaderResponse = { setHeader: (name: string, value: string) => unknown };

export function applyCustomerSecurityHeaders(response: HeaderResponse, production: boolean) {
  for (const [name, value] of Object.entries(customerProductionHeaders)) {
    // The local Vite development preview can be hosted inside an IDE iframe.
    // Production applies the anti-framing policy; no opener restrictions that
    // would break Firebase popup authentication.
    if (!production && (name === "X-Frame-Options" || name === "Content-Security-Policy")) continue;
    response.setHeader(name, value);
  }
}
