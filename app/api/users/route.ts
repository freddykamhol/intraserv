import { getUsers, saveUsers } from "@/lib/store";
import type { UserRole } from "@/lib/types";
import {
  generateUserToken,
  getCurrentUser,
  hashPassword,
  publicUser,
} from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: Response.json({ error: "unauthorized" }, { status: 401 }) };
  if (user.role !== "admin") return { error: Response.json({ error: "forbidden", message: "Nur Admins verwalten Benutzer." }, { status: 403 }) };
  return { user };
}

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const users = await getUsers();
  return Response.json({ users: users.map(publicUser) });
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "bad_request", message: "Body muss gültiges JSON sein." }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role: UserRole = body.role === "admin" ? "admin" : "normal";
  if (!username || username.length < 3) {
    return Response.json({ error: "bad_request", message: "Benutzername muss mindestens 3 Zeichen haben." }, { status: 400 });
  }
  if (password.length < 6) {
    return Response.json({ error: "bad_request", message: "Passwort muss mindestens 6 Zeichen haben." }, { status: 400 });
  }

  const users = await getUsers();
  if (users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
    return Response.json({ error: "conflict", message: "Benutzername ist bereits vergeben." }, { status: 409 });
  }

  const newUser = {
    id: `user-${Date.now()}`,
    username,
    passwordHash: hashPassword(password),
    role,
    token: generateUserToken(),
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);

  // Sobald der erste echte Benutzer erstellt wird, wird der Demo-User gelöscht.
  const demoIndex = users.findIndex((user) => user.username.toLowerCase() === "demo");
  if (demoIndex >= 0 && users.some((user) => user.username.toLowerCase() !== "demo")) {
    users.splice(demoIndex, 1);
    // Falls der neue Benutzer Normal ist und Demo der einzige Admin war: neuen Benutzer zum Admin machen.
    if (newUser.role !== "admin" && !users.some((user) => user.role === "admin")) {
      newUser.role = "admin";
    }
  }

  await saveUsers(users);
  return Response.json({ user: publicUser(newUser) }, { status: 201 });
}
