/** Standard-Schlüssel, solange API_KEYS nicht gesetzt ist (siehe .env.example). */
export const DEFAULT_API_KEY = "am_live_example_key_8f2a";

export function getApiKeys(): string[] {
  const raw = process.env.API_KEYS?.trim();
  if (!raw) return [DEFAULT_API_KEY];
  return raw
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);
}

export function isAuthorized(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  const keyHeader = request.headers.get("x-api-key")?.trim() ?? "";
  const key = bearer || keyHeader;
  if (!key) return false;
  return getApiKeys().includes(key);
}

export function unauthorized(): Response {
  return Response.json(
    { error: "unauthorized", message: "API-Schlüssel fehlt oder ungültig (Authorization: Bearer <key> oder X-API-Key)." },
    { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
  );
}

export function badRequest(message: string): Response {
  return Response.json({ error: "bad_request", message }, { status: 400 });
}
