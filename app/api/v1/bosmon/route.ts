import { badRequest, isAuthorized, unauthorized } from "@/lib/auth";
import { createAlarmFromTelegram, isSubric } from "@/lib/alarms";
import { getBosmonConfig, isBosmonConfigured, pingBosmon } from "@/lib/bosmon";
import { getAlarms } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Status der Bosmon-Anbindung: Konfiguration, Erreichbarkeit, letzte Weiterleitung. */
export async function GET(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  const config = getBosmonConfig();
  const ping = isBosmonConfigured() ? await pingBosmon() : { reachable: false, error: "BOSMON_URL nicht gesetzt" };
  const alarms = await getAlarms();
  const last = alarms.find((alarm) => alarm.bosmon);
  return Response.json({
    configured: isBosmonConfigured(),
    url: config.url,
    endpoint: config.endpoint,
    reachable: ping.reachable,
    httpStatus: ping.httpStatus,
    error: ping.error,
    lastForward: last?.bosmon ?? null,
    lastForwardAlarmId: last?.id ?? null,
  });
}

/** Test-Telegramm an Bosmon senden (wird auch als Alarm gespeichert). */
export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    /* leeres Body ist ok -> Standard-Testtelegramm */
  }
  const ric = typeof body.ric === "string" && body.ric.trim() ? body.ric.trim() : "092108";
  const message =
    typeof body.message === "string" && body.message.trim()
      ? body.message
      : "Test-Telegramm aus dem Alarmmonitor an Bosmon";
  if (!/^\d{5,6}$/.test(ric)) return badRequest("ric muss eine 5- oder 6-stellige Zahl sein.");
  const alarm = await createAlarmFromTelegram(
    {
      ric,
      subric: isSubric(body.subric) ? body.subric : "A",
      title: typeof body.title === "string" ? body.title : "Test",
      message,
    },
    { forward: true },
  );
  return Response.json({ alarm }, { status: 201 });
}
