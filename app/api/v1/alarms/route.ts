import { badRequest, isAuthorized, unauthorized } from "@/lib/auth";
import { createAlarmFromTelegram, isSubric } from "@/lib/alarms";
import { getAlarms } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAuthorized(request)) return unauthorized();

  const params = new URL(request.url).searchParams;
  let alarms = await getAlarms();

  const ric = params.get("ric");
  if (ric) alarms = alarms.filter((alarm) => alarm.ric === ric);

  const category = params.get("category");
  if (category) alarms = alarms.filter((alarm) => alarm.category === category);

  const subric = params.get("subric");
  if (subric) alarms = alarms.filter((alarm) => alarm.subric === subric);

  const since = params.get("since");
  if (since) {
    const sinceTime = Date.parse(since);
    if (!Number.isNaN(sinceTime)) {
      alarms = alarms.filter((alarm) => Date.parse(alarm.createdAt) >= sinceTime);
    }
  }

  const limitParam = Number(params.get("limit"));
  if (Number.isFinite(limitParam) && limitParam > 0) {
    alarms = alarms.slice(0, Math.min(limitParam, 500));
  }

  return Response.json({ count: alarms.length, alarms });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();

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

  const subric = isSubric(body.subric) ? body.subric : undefined;
  const title = typeof body.title === "string" ? body.title : typeof body.stichwort === "string" ? body.stichwort : undefined;
  const category = typeof body.category === "string" ? body.category : undefined;

  const alarm = await createAlarmFromTelegram(
    { ric, subric, title, message, category },
    { forward: process.env.BOSMON_FORWARD === "true" },
  );
  return Response.json({ alarm }, { status: 201 });
}
