import { badRequest, isAuthorized, unauthorized } from "@/lib/auth";
import { getAddresses, saveAddresses } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  const addresses = await getAddresses();
  return Response.json({ count: addresses.length, addresses });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return badRequest("Body muss gültiges JSON sein.");
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const street = typeof body.street === "string" ? body.street.trim() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  if (!name || !street || !city) return badRequest("name, street und city sind Pflichtfelder.");
  const addresses = await getAddresses();
  const address = {
    id: `addr-${Date.now()}`,
    name,
    street,
    city,
    status: "ok" as const,
  };
  addresses.push(address);
  await saveAddresses(addresses);
  return Response.json({ address }, { status: 201 });
}
