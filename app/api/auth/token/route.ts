import { getUsers } from "@/lib/store";
import {
  createSession,
  isValidUserToken,
  publicUser,
  sessionCookieHeader,
} from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Login-Umgehung per 128-Bit-Token im Link:
 *   https://…/api/auth/token?token=<32 hex Zeichen>
 * Setzt das Session-Cookie und leitet zur Startseite weiter.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!isValidUserToken(token)) {
    return Response.json({ error: "unauthorized", message: "Token fehlt oder ungültig." }, { status: 401 });
  }
  const users = await getUsers();
  const user = users.find((item) => item.token.toLowerCase() === token.toLowerCase());
  if (!user) {
    return Response.json({ error: "unauthorized", message: "Token unbekannt." }, { status: 401 });
  }
  const sessionToken = await createSession(user.id);
  return new Response(null, {
    status: 302,
    headers: { Location: new URL("/", request.url).toString(), "Set-Cookie": sessionCookieHeader(sessionToken) },
  });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "bad_request", message: "Body muss gültiges JSON sein." }, { status: 400 });
  }
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!isValidUserToken(token)) {
    return Response.json({ error: "unauthorized", message: "Token fehlt oder ungültig." }, { status: 401 });
  }
  const users = await getUsers();
  const user = users.find((item) => item.token.toLowerCase() === token.toLowerCase());
  if (!user) {
    return Response.json({ error: "unauthorized", message: "Token unbekannt." }, { status: 401 });
  }
  const sessionToken = await createSession(user.id);
  return Response.json(
    { user: publicUser(user) },
    { status: 200, headers: { "Set-Cookie": sessionCookieHeader(sessionToken) } },
  );
}
