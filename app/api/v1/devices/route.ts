import { isAuthorized, unauthorized } from "@/lib/auth";
import { getDevices } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  const devices = await getDevices();
  return Response.json({ count: devices.length, devices });
}
