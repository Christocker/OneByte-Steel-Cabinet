const READ_TIMEOUT_MS = 8_000;
const WRITE_TIMEOUT_MS = 20_000;

/**
 * `fetch` for Supabase that always finishes. A stalled connection fails instead
 * of leaving the page loading forever, and a read that hits a brief network or
 * server problem is tried once more. Writes are never repeated.
 */
export async function storageFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const isRead = !init.method || init.method === "GET";
  const attempt = () =>
    fetch(url, {
      ...init,
      signal: AbortSignal.timeout(isRead ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS),
    });

  if (!isRead) return attempt();
  try {
    const response = await attempt();
    if (response.status < 500) return response;
  } catch {
    // Retried below; a second failure reaches the caller.
  }
  return attempt();
}
