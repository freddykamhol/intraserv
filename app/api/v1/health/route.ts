import { getBosmonConfig, isBosmonConfigured, pingBosmon } from "@/lib/bosmon";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const config = getBosmonConfig();
  const bosmon = isBosmonConfigured() ? await pingBosmon() : { reachable: false, error: "BOSMON_URL nicht gesetzt" };
  return Response.json({
    status: "ok",
    service: "alarmmonitor-api",
    version: "1.0.0",
    time: new Date().toISOString(),
    bosmon: {
      configured: isBosmonConfigured(),
      url: config.url,
      endpoint: config.endpoint,
      reachable: bosmon.reachable,
      httpStatus: bosmon.httpStatus,
      error: bosmon.error,
    },
  });
}
