import { getUsers, saveUsers } from "@/lib/store";
import {
  generateUserToken,
  getCurrentUser,
  hashPassword,
  publicUser,
} from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const current = await getCurrentUser();
  if (!current) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (current.role !== "admin") {
    return Response.json({ error: "forbidden", message: "Nur Admins verwalten Benutzer." }, { status: 403 });
  }
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "bad_request", message: "Body muss gültiges JSON sein." }, { status: 400 });
  }

  const users = await getUsers();
  const user = users.find((item) => item.id === id);
  if (!user) return Response.json({ error: "not_found" }, { status: 404 });

  if (body.role === "admin" || body.role === "normal") {
    if (body.role === "normal" && user.role === "admin" && users.filter((item) => item.role === "admin").length === 1) {
      return Response.json({ error: "bad_request", message: "Der letzte Admin kann nicht abgewertet werden." }, { status: 400 });
    }
    user.role = body.role;
  }
  if (typeof body.password === "string" && body.password.length >= 6) {
    user.passwordHash = hashPassword(body.password);
  }
  if (body.regenerateToken === true) {
    user.token = generateUserToken();
  }
  await saveUsers(users);
  return Response.json({ user: publicUser(user) });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const current = await getCurrentUser();
  if (!current) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (current.role !== "admin") {
    return Response.json({ error: "forbidden", message: "Nur Admins verwalten Benutzer." }, { status: 403 });
  }
  const { id } = await params;
  if (id === current.id) {
    return Response.json({ error: "bad_request", message: "Eigenen Benutzer nicht löschen." }, { status: 400 });
  }
  const users = await getUsers();
  const target = users.find((item) => item.id === id);
  if (!target) return Response.json({ error: "not_found" }, { status: 404 });
  if (target.role === "admin" && users.filter((item) => item.role === "admin").length === 1) {
    return Response.json({ error: "bad_request", message: "Der letzte Admin kann nicht gelöscht werden." }, { status: 400 });
  }
  await saveUsers(users.filter((item) => item.id !== id));
  return Response.json({ ok: true, id });
}
