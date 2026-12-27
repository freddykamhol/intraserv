export type Subric = "A" | "B" | "C" | "D";
export type RicCategoryId = "fire" | "rescue" | "other";

export interface RicItem {
  ric: string;
  loop: string;
  note?: string;
}

export interface RicCategory {
  id: string;
  name: string;
  icon: RicCategoryId;
  color: string;
  note: string;
  subricOverrides: Partial<Record<Subric, string>>;
  /** Schlosszustand für die spätere Anzeige und Weitergabe von Meldetexten. Standard: gesperrt. */
  locked?: boolean;
  rics: RicItem[];
}

export interface BosmonResult {
  status: "sent" | "error" | "not_configured";
  httpStatus?: number;
  at: string;
  error?: string;
}

export interface AlarmItem {
  id: string;
  time: string;
  createdAt: string;
  ric: string;
  loop: string;
  category: string;
  subric: Subric;
  title: string;
  message: string;
  tone: "critical" | "warning" | "info";
  bosmon?: BosmonResult;
}

export interface AddressItem {
  id: string;
  name: string;
  street: string;
  city: string;
  status: "ok" | "needs-check";
}

export interface DeviceItem {
  id: string;
  name: string;
  type: string;
  status: "online" | "offline";
  lastSeen: string;
}

export type UserRole = "admin" | "normal";

export interface UserRecord {
  id: string;
  username: string;
  /** scrypt-Hash im Format scrypt:<saltHex>:<hashHex> */
  passwordHash: string;
  role: UserRole;
  /** 128-Bit-Token (16 Bytes, hex) — Login-Umgehung über ?token=… */
  token: string;
  createdAt: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  expiresAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  role: UserRole;
  token: string;
  createdAt: string;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    token: user.token,
    createdAt: user.createdAt,
  };
}

export const SUBRIC_DEFAULTS: Record<Subric, string> = {
  A: "ALARM",
  B: "EINSATZ",
  C: "ENTWARNUNG",
  D: "MITTEILUNG",
};

export function toneForSubric(subric: Subric): AlarmItem["tone"] {
  return subric === "A" ? "critical" : subric === "C" ? "info" : "warning";
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}
