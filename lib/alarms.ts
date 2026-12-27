import { getAlarms, getCategories, saveAlarms } from "./store";
import { sendTelegramToBosmon } from "./bosmon";
import {
  SUBRIC_DEFAULTS,
  formatTime,
  toneForSubric,
  type AlarmItem,
  type RicCategory,
  type Subric,
} from "./types";

export interface TelegramInput {
  ric: string;
  subric?: Subric;
  title?: string;
  message: string;
  category?: string;
}

export function isSubric(value: unknown): value is Subric {
  return value === "A" || value === "B" || value === "C" || value === "D";
}

export function findCategoryForRic(
  categories: RicCategory[],
  ric: string,
): RicCategory | undefined {
  return categories.find((category) => category.rics.some((item) => item.ric === ric));
}

/**
 * Erzeugt einen Alarm aus einem Telegramm (kommt von Bosmon) und speichert ihn.
 * Nur wenn `forward` gesetzt ist, wird der Alarm zusätzlich an Bosmon zurückgesendet
 * (Standard: aus, sonst würde Bosmon sich selbst anpingen).
 */
export async function createAlarmFromTelegram(
  input: TelegramInput,
  options: { forward?: boolean } = {},
): Promise<AlarmItem> {
  const categories = await getCategories();
  const matched = findCategoryForRic(categories, input.ric);
  const category = matched ?? categories.find((c) => c.id === input.category) ?? categories.find((c) => c.id === "other");
  const subric: Subric = input.subric ?? "A";
  const createdAt = new Date().toISOString();
  const alarm: AlarmItem = {
    id: `${Date.now()}-${input.ric}`,
    time: formatTime(createdAt),
    createdAt,
    ric: input.ric,
    loop: matched?.rics.find((item) => item.ric === input.ric)?.loop ?? input.ric,
    category: category?.id ?? "other",
    subric,
    title: input.title?.trim() || `${subric} ${input.ric}`,
    message: input.message.trim(),
    tone: toneForSubric(subric),
  };
  if (options.forward) {
    alarm.bosmon = await sendTelegramToBosmon(alarm);
  }

  const alarms = await getAlarms();
  alarms.unshift(alarm);
  await saveAlarms(alarms);
  return alarm;
}

/**
 * Parst einen reinen Telegramm-Text, z. B.:
 *   "092108 A H0 DLK Tragehilfe ... HM202666613"
 * RIC = erste 5–6-stellige Zahl, SubRIC = folgendes A/B/C/D.
 */
export function parseTelegramText(raw: string): TelegramInput | null {
  const match = raw.match(/(\d{5,6})\s*([ABCD])?\b/);
  if (!match) return null;
  const ric = match[1];
  const subric = (match[2] as Subric | undefined) ?? "A";
  const message = raw.slice(match.index! + match[0].length).trim();
  return { ric, subric, message: message || raw.trim() };
}

export function subricLabel(category: RicCategory | undefined, subric: Subric): string {
  return category?.subricOverrides?.[subric]?.trim() || SUBRIC_DEFAULTS[subric];
}
