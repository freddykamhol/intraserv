import { promises as fs } from "fs";
import { randomBytes, scryptSync } from "crypto";
import path from "path";
import type {
  AddressItem,
  AlarmItem,
  DeviceItem,
  RicCategory,
  SessionRecord,
  UserRecord,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

async function readJson<T>(file: string, seed: () => T): Promise<T> {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, file), "utf8");
    const parsed = JSON.parse(raw) as T;
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    /* Datei fehlt oder ist ungültig -> Seed anlegen */
  }
  const seeded = seed();
  await writeJson(file, seeded);
  return seeded;
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const target = path.join(DATA_DIR, file);
  const tmp = `${target}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, target);
}

function seedAlarms(): AlarmItem[] {
  const createdAt = new Date().toISOString();
  return [
    {
      id: "sample-hm202666613",
      time: "02:54:05",
      createdAt,
      ric: "092108",
      loop: "DLK FF Holzminden",
      category: "fire",
      subric: "A",
      title: "H0 DLK",
      message:
        "Tragehilfe DLK Holzminden Holzminden Schlüterstraße 1 Beckmann, Inrid RTW und NEF vor Ort HM202666613 Hol, StBM-HOL",
      tone: "warning",
    },
  ];
}

function seedCategories(): RicCategory[] {
  return [
    {
      id: "fire",
      name: "Feuerwehr",
      icon: "fire",
      color: "#ff7417",
      note: "",
      subricOverrides: {},
      locked: true,
      rics: [{ ric: "092108", loop: "DLK FF Holzminden" }],
    },
    {
      id: "rescue",
      name: "Rettungsdienst",
      icon: "rescue",
      color: "#eaff00",
      note: "",
      subricOverrides: {},
      locked: true,
      rics: [],
    },
    {
      id: "other",
      name: "Sonstige",
      icon: "other",
      color: "#8fbcff",
      note: "",
      subricOverrides: {},
      locked: true,
      rics: [],
    },
  ];
}

function seedAddresses(): AddressItem[] {
  return [
    {
      id: "addr-schlueterstrasse-1",
      name: "Beckmann, Inrid",
      street: "Schlüterstraße 1",
      city: "Holzminden",
      status: "ok",
    },
    {
      id: "addr-holzminden-zentrum",
      name: "Leitstelle Holzminden",
      street: "Marktplatz 1",
      city: "Holzminden",
      status: "ok",
    },
  ];
}

function seedDevices(): DeviceItem[] {
  const names = [
    "Bosmon Server",
    "FMS Holzminden",
    "Pager DLK FF Holzminden",
    "Pager FF Holzminden",
    "Sirene Holzminden",
    "Funkmeldesystem 1",
    "Funkmeldesystem 2",
    "Leitstellen-Workstation 1",
    "Leitstellen-Workstation 2",
    "Alarmmonitor Server",
    "Drucker Leitstelle",
    "Tablet Einsatzleitung",
    "Tablet Einsatzleitung 2",
    "Gateway Telegramm-Empfang",
    "Gateway Bosmon",
    "Sensor Tor 1",
    "Sensor Tor 2",
    "Wetterstation",
    "Backup-Server",
    "Netzwerk-Switch 1",
    "Netzwerk-Switch 2",
    "UPS USV 1",
    "UPS USV 2",
    "Monitoring-Node",
  ];
  const now = new Date().toISOString();
  return names.map((name, i) => ({
    id: `device-${i + 1}`,
    name,
    type: i < 2 ? "server" : i < 6 ? "funk" : i < 10 ? "workstation" : "geraet",
    status: "online",
    lastSeen: now,
  }));
}

export async function getAlarms(): Promise<AlarmItem[]> {
  return readJson<AlarmItem[]>("alarms.json", seedAlarms);
}

export async function saveAlarms(alarms: AlarmItem[]): Promise<void> {
  await writeJson("alarms.json", alarms);
}

export async function getCategories(): Promise<RicCategory[]> {
  const categories = await readJson<RicCategory[]>("rics.json", seedCategories);
  return categories.map((category) => ({ ...category, locked: category.locked ?? true }));
}

export async function saveCategories(categories: RicCategory[]): Promise<void> {
  await writeJson("rics.json", categories);
}

export async function getAddresses(): Promise<AddressItem[]> {
  return readJson<AddressItem[]>("addresses.json", seedAddresses);
}

export async function saveAddresses(addresses: AddressItem[]): Promise<void> {
  await writeJson("addresses.json", addresses);
}

export async function getDevices(): Promise<DeviceItem[]> {
  return readJson<DeviceItem[]>("devices.json", seedDevices);
}

export async function saveDevices(devices: DeviceItem[]): Promise<void> {
  await writeJson("devices.json", devices);
}

function seedUsers(): UserRecord[] {
  const salt = randomBytes(16);
  const hash = scryptSync("demo123", salt, 64);
  return [
    {
      id: "user-demo",
      username: "demo",
      passwordHash: `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`,
      role: "admin",
      token: randomBytes(16).toString("hex"),
      createdAt: new Date().toISOString(),
    },
  ];
}

export async function getUsers(): Promise<UserRecord[]> {
  return readJson<UserRecord[]>("users.json", seedUsers);
}

export async function saveUsers(users: UserRecord[]): Promise<void> {
  await writeJson("users.json", users);
}

export async function getSessions(): Promise<SessionRecord[]> {
  return readJson<SessionRecord[]>("sessions.json", () => []);
}

export async function saveSessions(sessions: SessionRecord[]): Promise<void> {
  await writeJson("sessions.json", sessions);
}
