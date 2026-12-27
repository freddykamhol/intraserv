import type { AlarmItem, BosmonResult } from "./types";

export interface BosmonConfig {
  /** Basis-URL des Bosmon-Servers, z. B. http://192.168.1.10:8080 */
  url: string | null;
  /** API-Key für Bosmon (optional, wird als Bearer gesendet) */
  apiKey: string | null;
  /** Pfad des Alarm-Endpunkts, Standard: /bosmon/api/alarm */
  endpoint: string;
  timeoutMs: number;
}

export function getBosmonConfig(): BosmonConfig {
  const url = process.env.BOSMON_URL?.trim().replace(/\/$/, "") || null;
  return {
    url,
    apiKey: process.env.BOSMON_API_KEY?.trim() || null,
    endpoint: process.env.BOSMON_ENDPOINT?.trim() || "/bosmon/api/alarm",
    timeoutMs: Number(process.env.BOSMON_TIMEOUT_MS) || 5000,
  };
}

export function isBosmonConfigured(): boolean {
  return Boolean(getBosmonConfig().url);
}

/**
 * Sendet ein Telegramm (RIC + SubRIC + Meldungstext) an Bosmon.
 * Das Payload enthält bewusst mehrere Feld-Aliase, damit es mit
 * unterschiedlichen Bosmon-Versionen / Schnittstellen-Layouts funktioniert.
 */
export async function sendTelegramToBosmon(alarm: AlarmItem): Promise<BosmonResult> {
  const config = getBosmonConfig();
  if (!config.url) {
    return { status: "not_configured", at: new Date().toISOString() };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const response = await fetch(`${config.url}${config.endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        ric: alarm.ric,
        subric: alarm.subric,
        category: alarm.category,
        title: alarm.title,
        message: alarm.message,
        text: alarm.message,
        loop: alarm.loop,
        timestamp: alarm.createdAt,
        source: "alarmmonitor",
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        status: "error",
        httpStatus: response.status,
        at: new Date().toISOString(),
        error: `Bosmon antwortete mit HTTP ${response.status}`,
      };
    }
    return { status: "sent", httpStatus: response.status, at: new Date().toISOString() };
  } catch (error) {
    return {
      status: "error",
      at: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unbekannter Fehler beim Bosmon-Request",
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Prüft, ob der Bosmon-Server erreichbar ist (GET auf die Basis-URL). */
export async function pingBosmon(): Promise<{ reachable: boolean; httpStatus?: number; error?: string }> {
  const config = getBosmonConfig();
  if (!config.url) return { reachable: false, error: "BOSMON_URL nicht gesetzt" };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(config.url, {
      method: "GET",
      headers: config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {},
      signal: controller.signal,
    });
    return { reachable: response.ok, httpStatus: response.status };
  } catch (error) {
    return { reachable: false, error: error instanceof Error ? error.message : "Unbekannter Fehler" };
  } finally {
    clearTimeout(timer);
  }
}
