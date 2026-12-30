// Browsers set Origin and Host themselves, so another site cannot forge a match.
// Host is used because request.url holds the server's own address (such as
// localhost) when the site is published through a tunnel like Tailscale.
export function isSameOrigin(request: Request) {
  const requestHost = request.headers.get("host") ?? new URL(request.url).host;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === requestHost;
    } catch {
      return false;
    }
  }

  // Fall back to Fetch Metadata when the Origin header is absent.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) {
    return fetchSite === "same-origin";
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === requestHost;
    } catch {
      return false;
    }
  }

  return false;
}
