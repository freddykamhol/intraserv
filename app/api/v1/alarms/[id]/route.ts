import { isAuthorized, unauthorized } from "@/lib/auth";
import { getAlarms, saveAlarms } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isAuthorized(_request)) return unauthorized();
  const { id } = await params;
  const alarms = await getAlarms();
  const alarm = alarms.find((item) => item.id === id);
  if (!alarm) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ alarm });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isAuthorized(request)) return unauthorized();
  const { id } = await params;
  const alarms = await getAlarms();
  const remaining = alarms.filter((item) => item.id !== id);
  if (remaining.length === alarms.length) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  await saveAlarms(remaining);
  return Response.json({ ok: true, id });
}
