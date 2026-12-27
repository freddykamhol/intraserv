import { POST as telegramPost } from "../telegram/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Alias für POST /api/v1/telegram — Bosmon kann diese URL direkt eintragen. */
export async function POST(request: Request) {
  return telegramPost(request);
}
