import { getUsers } from "@/lib/store";
import {
  createSession,
  destroySession,
  getCurrentUser,
  publicUser,
  sessionCookieHeader,
  clearSessionCookieHeader,
  verifyPassword,
} from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "bad_request", message: "Body muss gültiges JSON sein." }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password) {
    return Response.json({ error: "bad_request", message: "Benutzername und Passwort sind Pflicht." }, { status: 400 });
  }
  const users = await getUsers();
  const user = users.find((item) => item.username.toLowerCase() === username.toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return Response.json({ error: "unauthorized", message: "Benutzername oder Passwort falsch." }, { status: 401 });
  }
  const sessionToken = await createSession(user.id);
  return Response.json(
    { user: publicUser(user) },
    { status: 200, headers: { "Set-Cookie": sessionCookieHeader(sessionToken) } },
  );
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (user) {
    // Session-Cookie entfernen; die Session selbst wird über den Cookie-Wert gelöscht.
    const { cookies } = await import("next/headers");
    const token = (await cookies()).get("am_session")?.value;
    if (token) await destroySession(token);
  }
  return Response.json(
    { ok: true },
    { headers: { "Set-Cookie": clearSessionCookieHeader() } },
  );
}
