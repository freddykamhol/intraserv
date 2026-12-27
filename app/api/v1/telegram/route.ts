import { badRequest, getApiKeys, isAuthorized, unauthorized } from "@/lib/auth";
import { createAlarmFromTelegram, isSubric, parseTelegramText } from "@/lib/alarms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Telegramm-Empfang von Bosmon (FMS / Alarmierung).
 * Akzeptiert JSON oder reinen Text per POST, sowie Query-Parameter per GET:
 *   POST JSON: { "ric": "092108", "subric": "A", "message": "...", "title": "..." }
 *   POST Text:  "092108 A H0 DLK Tragehilfe ..."
 *   GET:        /api/v1/telegram?ric=092108&subric=A&message=...&api_key=...
 * Der Alarm wird gespeichert; eine Weiterleitung an Bosmon erfolgt nur mit BOSMON_FORWARD=true.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const apiKey = params.get("api_key") ?? "";
  if (!isAuthorized(request) && !getApiKeys().includes(apiKey)) return unauthorized();
  const ric = params.get("ric")?.trim() ?? "";
  const message = params.get("message") ?? params.get("text") ?? params.get("meldung") ?? "";
  if (!/^\d{5,6}$/.test(ric)) return badRequest("ric muss eine 5- oder 6-stellige Zahl sein.");
  if (!message.trim()) return badRequest("message (oder text/meldung) darf nicht leer sein.");
  const alarm = await createAlarmFromTelegram(
    {
      ric,
      subric: isSubric(params.get("subric")) ? (params.get("subric") as "A" | "B" | "C" | "D") : undefined,
      title: params.get("title") ?? params.get("stichwort") ?? undefined,
      message,
      category: params.get("category") ?? undefined,
    },
    { forward: process.env.BOSMON_FORWARD === "true" },
  );
  return Response.json({ alarm }, { status: 201 });
}
export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return badRequest("Body muss gültiges JSON sein.");
    }
    const ric = typeof body.ric === "string" ? body.ric.trim() : "";
    const message =
      typeof body.message === "string"
        ? body.message
        : typeof body.text === "string"
          ? body.text
          : typeof body.meldung === "string"
            ? body.meldung
            : "";
    if (!/^\d{5,6}$/.test(ric)) return badRequest("ric muss eine 5- oder 6-stellige Zahl sein.");
    if (!message.trim()) return badRequest("message (oder text/meldung) darf nicht leer sein.");
    const alarm = await createAlarmFromTelegram(
      {
        ric,
        subric: isSubric(body.subric) ? body.subric : undefined,
        title: typeof body.title === "string" ? body.title : typeof body.stichwort === "string" ? body.stichwort : undefined,
        message,
        category: typeof body.category === "string" ? body.category : undefined,
      },
      { forward: process.env.BOSMON_FORWARD === "true" },
    );
    return Response.json({ alarm }, { status: 201 });
  }

  // Reiner Telegramm-Text
  const raw = await request.text();
  const parsed = parseTelegramText(raw);
  if (!parsed) {
    return badRequest("Kein Telegramm erkannt: Erwartet wird z. B. '092108 A Meldungstext'.");
  }
  const alarm = await createAlarmFromTelegram(parsed, { forward: process.env.BOSMON_FORWARD === "true" });
  return Response.json({ alarm }, { status: 201 });
}
