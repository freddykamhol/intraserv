import { badRequest, isAuthorized, unauthorized } from "@/lib/auth";
import { getCategories, saveCategories } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  const categories = await getCategories();
  return Response.json({ categories });
}

/** RIC zu einer Kategorie hinzufügen. Body: { category, ric, loop, note? } */
export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return badRequest("Body muss gültiges JSON sein.");
  }
  const categoryId = typeof body.category === "string" ? body.category : "";
  const ric = typeof body.ric === "string" ? body.ric.trim() : "";
  const loop = typeof body.loop === "string" ? body.loop.trim() : "";
  if (!categoryId || !/^\d{5,6}$/.test(ric) || !loop) {
    return badRequest("category, ric (5-6-stellig) und loop sind Pflichtfelder.");
  }
  const categories = await getCategories();
  const target = categories.find((category) => category.id === categoryId);
  if (!target) return Response.json({ error: "not_found", message: "Kategorie nicht gefunden." }, { status: 404 });
  if (target.locked) return Response.json({ error: "locked", message: "Kategorie ist gesperrt." }, { status: 423 });
  if (target.rics.some((item) => item.ric === ric)) {
    return badRequest("Diese RIC ist in der Kategorie bereits angelegt.");
  }
  target.rics.push({ ric, loop, note: typeof body.note === "string" ? body.note : undefined });
  await saveCategories(categories);
  return Response.json({ category: target }, { status: 201 });
}
