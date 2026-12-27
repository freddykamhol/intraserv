"use client";

import { useEffect, useState } from "react";

type Section = "monitor" | "adressen" | "api" | "benutzer";
type AppUser = { id: string; username: string; role: "admin" | "normal"; token: string; createdAt: string };
type RicCategoryId = "fire" | "rescue" | "other";
type Subric = "A" | "B" | "C" | "D";
type RicItem = { ric: string; loop: string; note?: string };
type RicCategory = { id: string; name: string; icon: RicCategoryId; color: string; note: string; subricOverrides: Partial<Record<Subric, string>>; locked?: boolean; rics: RicItem[] };
type AlarmItem = { id: string; time: string; createdAt: string; ric: string; loop: string; category: string; subric: Subric; title: string; message: string; tone: "critical" | "warning" | "info" };
const categoryStorageKey = "alarmmonitor-ric-categories";
type SavedCategories = { version: 2; categories: RicCategory[] };

const subricDefaults: Record<Subric, string> = { A: "ALARM", B: "EINSATZ", C: "ENTWARNUNG", D: "MITTEILUNG" };
const subricColors: Record<Subric, string> = { A: "#ff554b", B: "#4a9cff", C: "#35c982", D: "#f1f3ed" };

const initialAlarms: AlarmItem[] = [
  { id: "sample-hm202666613", time: "02:54:05", createdAt: new Date().toISOString(), ric: "092108", loop: "DLK FF Holzminden", category: "fire", subric: "A", title: "H0 DLK", message: "Tragehilfe DLK Holzminden Holzminden Schlüterstraße 1 Beckmann, Inrid RTW und NEF vor Ort HM202666613 Hol, StBM-HOL", tone: "warning" },
];

const ricCategories: RicCategory[] = [
  { id: "fire", name: "Feuerwehr", icon: "fire", color: "#ff7417", note: "", subricOverrides: {}, locked: true, rics: initialAlarms.filter((alarm) => alarm.category === "fire").map(({ ric, loop }) => ({ ric, loop })) },
  { id: "rescue", name: "Rettungsdienst", icon: "rescue", color: "#eaff00", note: "", subricOverrides: {}, locked: true, rics: initialAlarms.filter((alarm) => alarm.category === "rescue").map(({ ric, loop }) => ({ ric, loop })) },
  { id: "other", name: "Sonstige", icon: "other", color: "#8fbcff", note: "", subricOverrides: {}, locked: true, rics: initialAlarms.filter((alarm) => alarm.category === "other").map(({ ric, loop }) => ({ ric, loop })) },
];

function Icon({ name }: { name: Section | "bell" | "plus" | "arrow" | "pin" | "copy" | "check" | "fire" | "rescue" | "other" | "lock" | "unlock" | "users" }) {
  const paths: Record<string, React.ReactNode> = {
    monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4M7 9h4m-4 4h8"/></>,
    adressen: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    api: <><path d="m8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14"/></>,
    benutzer: <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16.5 14.5a5.5 5.5 0 0 1 5 5.5"/></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/></>,
    plus: <path d="M12 5v14m-7-7h14"/>, arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    fire: <><path d="M12 22c4.2 0 7-2.8 7-6.5 0-3.1-1.8-5.2-4.8-8.5.1 2.5-.7 3.5-1.5 4.2C12.2 7.3 10 4.8 7.3 3 8 6.7 5 9.5 5 14.5 5 18.8 7.8 22 12 22Z"/><path d="M12 22c-1.6-1-2.4-2.1-2.4-3.7 0-1.5 1-2.7 2.4-3.8 1.4 1.2 2.5 2.4 2.5 3.9 0 1.5-.9 2.7-2.5 3.6Z"/></>,
    rescue: <><path d="M10 2h4v4h-4zM10 18h4v4h-4zM2 10h4v4H2zm16 0h4v4h-4z"/><path d="m8.2 8.2 2.1 2.1m3.4 3.4 2.1 2.1m0-7.6-2.1 2.1m-3.4 3.4-2.1 2.1"/></>,
    other: <><path d="M4 20 14.5 9.5m-8 8L4 20m4.5-1.5 2-2m.5-8 6.5-6.5a2.1 2.1 0 0 1 3 3L14 11.5M7 6l11 11M5 8l3-3 11 11-3 3Z"/></>,
    lock: <><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none"/></>,
    unlock: <><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5"/><circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none"/></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function Home() {
  const [section, setSection] = useState<Section>("monitor");
  const [categories, setCategories] = useState<RicCategory[]>(ricCategories);
  const [alarms, setAlarms] = useState<AlarmItem[]>(initialAlarms);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [selectedRicCategory, setSelectedRicCategory] = useState("fire");
  const [ricSearch, setRicSearch] = useState("");
  const [modal, setModal] = useState<"ric" | "category" | "alarm" | null>(null);
  const [formError, setFormError] = useState("");
  const [ricForm, setRicForm] = useState({ category: "fire", ric: "", loop: "", note: "" });
  const [alarmForm, setAlarmForm] = useState({ category: "fire", ric: "092108", subric: "A" as Subric, title: "", message: "" });
  const [categoryForm, setCategoryForm] = useState<{ name: string; color: string; note: string; subricOverrides: Partial<Record<Subric, string>> }>({ name: "", color: "#d77bf2", note: "", subricOverrides: {} });
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingRic, setEditingRic] = useState<{ categoryId: string; ric: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [apiHealth, setApiHealth] = useState<{ status?: string; bosmon?: { configured?: boolean; reachable?: boolean; error?: string } } | null>(null);
  const [apiTestResult, setApiTestResult] = useState("");
  const [apiTesting, setApiTesting] = useState(false);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [users, setUsers] = useState<AppUser[]>([]);
  const [userForm, setUserForm] = useState({ username: "", password: "", role: "normal" as "admin" | "normal" });
  const [userError, setUserError] = useState("");
  const [userNotice, setUserNotice] = useState("");
  useEffect(() => {
    let cancelled = false;
    const finish = (user: AppUser | null) => { if (!cancelled) { setCurrentUser(user); setAuthChecked(true); } };
    const loadMe = () => fetch("/api/auth/me").then((r) => r.json()).then((d) => finish(d.user ?? null)).catch(() => finish(null));
    const token = new URLSearchParams(window.location.search).get("token");
    if (token) {
      fetch("/api/auth/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          window.history.replaceState(null, "", window.location.pathname);
          if (d?.user) finish(d.user); else loadMe();
        })
        .catch(() => loadMe());
    } else {
      loadMe();
    }
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (section !== "benutzer" || currentUser?.role !== "admin") return;
    fetch("/api/users").then((r) => (r.ok ? r.json() : null)).then((d) => { if (Array.isArray(d?.users)) setUsers(d.users); }).catch(() => {});
  }, [section, currentUser]);
  const doLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError("");
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(loginForm) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { setLoginError(data.message ?? "Anmeldung fehlgeschlagen."); return; }
    setCurrentUser(data.user);
    setLoginForm({ username: "", password: "" });
  };
  const doLogout = async () => {
    await fetch("/api/auth/login", { method: "DELETE" }).catch(() => {});
    setCurrentUser(null);
    setSection("monitor");
  };
  const loadUsers = () => fetch("/api/users").then((r) => (r.ok ? r.json() : null)).then((d) => { if (Array.isArray(d?.users)) setUsers(d.users); }).catch(() => {});
  const createUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUserError(""); setUserNotice("");
    const response = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(userForm) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { setUserError(data.message ?? "Benutzer konnte nicht erstellt werden."); return; }
    setUserForm({ username: "", password: "", role: "normal" });
    setUserNotice(`Benutzer „${data.user.username}“ erstellt. 128-Bit-Token: ${data.user.token}`);
    loadUsers();
  };
  const patchUser = async (id: string, patch: Record<string, unknown>) => {
    const response = await fetch(`/api/users/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    if (response.ok) loadUsers();
  };
  const deleteUser = async (id: string, username: string) => {
    if (!window.confirm(`Benutzer „${username}“ wirklich löschen?`)) return;
    const response = await fetch(`/api/users/${id}`, { method: "DELETE" });
    if (response.ok) loadUsers();
  };
  useEffect(() => {
    const firstTick = window.setTimeout(() => setNow(new Date()), 0);
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => { window.clearTimeout(firstTick); window.clearInterval(timer); };
  }, []);
  // Alarme kommen von Bosmon über die API — Monitor lädt sie regelmäßig nach.
  useEffect(() => {
    let cancelled = false;
    const loadAlarms = () => {
      fetch("/api/v1/alarms?limit=100", { headers: { Authorization: "Bearer am_live_example_key_8f2a" } })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => { if (!cancelled && Array.isArray(data?.alarms)) setAlarms(data.alarms); })
        .catch(() => { /* API nicht erreichbar: lokale Ansicht behalten */ });
    };
    loadAlarms();
    const timer = window.setInterval(loadAlarms, 10000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, []);
  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(categoryStorageKey);
        const savedAlarms = window.localStorage.getItem("alarmmonitor-alarms");
        if (saved) {
          const parsed = JSON.parse(saved) as SavedCategories | RicCategory[] | null;
          // Der bisherige Schalter steuerte die Bearbeitung. Für Meldetexte gilt ein neuer Standard.
          const storedCategories = Array.isArray(parsed)
            ? parsed.map((category) => ({ ...category, locked: true }))
            : parsed?.version === 2 ? parsed.categories : [];
          if (storedCategories.length) {
            setCategories(storedCategories);
            setSelectedRicCategory(storedCategories[0].id);
          }
        }
        if (savedAlarms) {
          const parsedAlarms = JSON.parse(savedAlarms) as AlarmItem[];
          if (Array.isArray(parsedAlarms)) setAlarms(parsedAlarms);
        }
      } catch { /* Falls gespeicherte Daten ungültig sind, mit den Beispielen starten. */ }
      setCategoriesLoaded(true);
    }, 0);
    return () => window.clearTimeout(loadTimer);
  }, []);
  useEffect(() => {
    if (categoriesLoaded) {
      try {
        const saved: SavedCategories = { version: 2, categories };
        window.localStorage.setItem(categoryStorageKey, JSON.stringify(saved));
        window.localStorage.setItem("alarmmonitor-alarms", JSON.stringify(alarms));
      } catch { /* Die Ansicht bleibt auch ohne lokalen Speicher nutzbar. */ }
    }
  }, [categories, alarms, categoriesLoaded]);
  const labels: Record<Section, string> = { monitor: "Dash / Monitor", adressen: "Adressen", api: "API", benutzer: "Benutzer" };
  const visibleSections = (Object.keys(labels) as Section[]).filter((key) => key !== "benutzer" || currentUser?.role === "admin");
  useEffect(() => {
    if (section !== "api") return;
    let cancelled = false;
    fetch("/api/v1/health")
      .then((response) => response.json())
      .then((data) => { if (!cancelled) setApiHealth(data); })
      .catch(() => { if (!cancelled) setApiHealth({ status: "offline" }); });
    return () => { cancelled = true; };
  }, [section]);
  const sendTestTelegram = async () => {
    setApiTesting(true);
    setApiTestResult("");
    try {
      const response = await fetch("/api/v1/telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer am_live_example_key_8f2a" },
        body: JSON.stringify({ ric: "092108", subric: "A", title: "Test", message: "Test-Telegramm von Bosmon" }),
      });
      const data = await response.json().catch(() => ({}));
      setApiTestResult(response.ok ? `Telegramm von Bosmon empfangen und gespeichert (ID ${data.alarm?.id ?? "?"})` : `Fehler ${response.status}: ${data.message ?? "unbekannt"}`);
    } catch (error) {
      setApiTestResult(`Fehler: ${error instanceof Error ? error.message : "unbekannt"}`);
    } finally {
      setApiTesting(false);
    }
  };
  const apiBase = typeof window !== "undefined" ? window.location.origin : "";
  const categoryColor = (id: string) => categories.find((category) => category.id === id)?.color ?? "#eaff00";
  const searchValue = ricSearch.trim().toLocaleLowerCase("de-DE");
  const searchedRics = categories.flatMap((category) => category.rics.filter((ric) => `${ric.ric} ${ric.loop} ${ric.note ?? ""} ${category.name}`.toLocaleLowerCase("de-DE").includes(searchValue)).map((ric) => ({ category, ric })));
  const todayKey = new Date().toDateString();
  const todayAlarms = alarms.filter((alarm) => new Date(alarm.createdAt).toDateString() === todayKey);
  const thisYearAlarms = alarms.filter((alarm) => new Date(alarm.createdAt).getFullYear() === new Date().getFullYear());
  const openNewAlarm = () => { const firstCategory = categories[0]; setAlarmForm({ category: firstCategory?.id ?? "fire", ric: firstCategory?.rics[0]?.ric ?? "", subric: "A", title: "", message: "" }); setFormError(""); setModal("alarm"); };
  const removeAlarm = (id: string) => { if (window.confirm("Diese Meldung aus dem Monitor entfernen?")) { setAlarms((current) => current.filter((alarm) => alarm.id !== id)); void fetch(`/api/v1/alarms/${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: "Bearer am_live_example_key_8f2a" } }).catch(() => {}); } };
  const closeModal = () => { setModal(null); setFormError(""); };
  const addRic = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ricValue = ricForm.ric.trim();
    if (!ricValue || !ricForm.loop.trim()) { setFormError("RIC und Schleife müssen ausgefüllt sein."); return; }
    if (categories.some((category) => category.rics.some((ric) => ric.ric === ricValue && !(editingRic?.categoryId === category.id && editingRic.ric === ric.ric)))) { setFormError("Diese RIC ist bereits angelegt."); return; }
    if (editingRic) {
      setCategories((current) => current.map((category) => ({ ...category, rics: category.id === ricForm.category ? [...category.rics.filter((ric) => !(category.id === editingRic.categoryId && ric.ric === editingRic.ric)), { ric: ricValue, loop: ricForm.loop.trim(), note: ricForm.note.trim() }] : category.rics.filter((ric) => !(category.id === editingRic.categoryId && ric.ric === editingRic.ric)) })));
      setEditingRic(null);
      closeModal();
      return;
    }
    setCategories((current) => current.map((category) => category.id === ricForm.category ? { ...category, rics: [...category.rics, { ric: ricValue, loop: ricForm.loop.trim(), note: ricForm.note.trim() }] } : category));
    setSelectedRicCategory(ricForm.category);
    setRicForm({ category: ricForm.category, ric: "", loop: "", note: "" });
    closeModal();
  };
  const openNewRic = () => { setEditingRic(null); setRicForm({ category: selectedRicCategory, ric: "", loop: "", note: "" }); setFormError(""); setModal("ric"); };
  const openEditRic = (categoryId: string, ric: RicItem) => { setEditingRic({ categoryId, ric: ric.ric }); setRicForm({ category: categoryId, ric: ric.ric, loop: ric.loop, note: ric.note ?? "" }); setFormError(""); setModal("ric"); };
  const removeRic = (categoryId: string, ricNumber: string) => {
    if (!window.confirm("Diese RIC wirklich entfernen?")) return;
    setCategories((current) => current.map((category) => category.id === categoryId ? { ...category, rics: category.rics.filter((ric) => ric.ric !== ricNumber) } : category));
  };
  const removeCategory = (categoryId: string) => {
    const category = categories.find((item) => item.id === categoryId);
    if (!category || category.rics.length || !window.confirm(`Kategorie „${category.name}“ löschen?`)) return;
    setCategories((current) => current.filter((item) => item.id !== categoryId));
    const next = categories.find((item) => item.id !== categoryId);
    if (next) setSelectedRicCategory(next.id);
  };
  const toggleCategoryLock = (categoryId: string) => { setCategories((current) => current.map((category) => category.id === categoryId ? { ...category, locked: !category.locked } : category)); };
  const addAlarm = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const category = categories.find((item) => item.id === alarmForm.category);
    const ric = category?.rics.find((item) => item.ric === alarmForm.ric);
    if (!category || !ric) { setFormError("Bitte eine RIC aus der gewählten Kategorie auswählen."); return; }
    const createdAt = new Date();
    const time = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(createdAt);
    setAlarms((current) => [{ id: `${createdAt.getTime()}-${ric.ric}`, time, createdAt: createdAt.toISOString(), ric: ric.ric, loop: ric.loop, category: category.id, subric: alarmForm.subric, title: alarmForm.title.trim(), message: alarmForm.message.trim(), tone: alarmForm.subric === "A" ? "critical" : alarmForm.subric === "C" ? "info" : "warning" }, ...current]);
    void fetch("/api/v1/alarms", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer am_live_example_key_8f2a" }, body: JSON.stringify({ ric: ric.ric, subric: alarmForm.subric, title: alarmForm.title.trim(), message: alarmForm.message.trim(), category: category.id }) }).catch(() => {});
    closeModal();
  };
  const addCategory = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = categoryForm.name.trim();
    if (!name) { setFormError("Bitte einen Kategorienamen eingeben."); return; }
    if (categories.some((category) => category.id !== editingCategoryId && category.name.toLocaleLowerCase("de-DE") === name.toLocaleLowerCase("de-DE"))) { setFormError("Dieser Kategoriename ist bereits vergeben."); return; }
    if (categories.some((category) => category.id !== editingCategoryId && category.color.toLowerCase() === categoryForm.color.toLowerCase())) { setFormError("Diese Farbe wird bereits von einer Kategorie verwendet."); return; }
    if (editingCategoryId) {
      setCategories((current) => current.map((category) => category.id === editingCategoryId ? { ...category, name, color: categoryForm.color, note: categoryForm.note.trim(), subricOverrides: categoryForm.subricOverrides } : category));
      closeModal();
      setEditingCategoryId(null);
      return;
    }
    const id = `category-${Date.now()}`;
    setCategories((current) => [...current, { id, name, icon: "other", color: categoryForm.color, note: categoryForm.note.trim(), subricOverrides: categoryForm.subricOverrides, locked: true, rics: [] }]);
    setSelectedRicCategory(id);
    setCategoryForm({ name: "", color: "#d77bf2", note: "", subricOverrides: {} });
    closeModal();
  };
  const openNewCategory = () => { setEditingCategoryId(null); setCategoryForm({ name: "", color: "#d77bf2", note: "", subricOverrides: {} }); setFormError(""); setModal("category"); };
  const openEditCategory = (category: RicCategory) => { setEditingCategoryId(category.id); setCategoryForm({ name: category.name, color: category.color, note: category.note ?? "", subricOverrides: category.subricOverrides ?? {} }); setFormError(""); setModal("category"); };

  if (!authChecked) {
    return <main className="login-screen"><p className="eyebrow">ALARMMONITOR</p><p className="subtitle">Lade …</p></main>;
  }
  if (!currentUser) {
    return (
      <main className="login-screen">
        <form className="login-card" onSubmit={doLogin}>
          <span className="brand-mark">A</span>
          <h1>Alarmmonitor</h1>
          <p className="subtitle">Bitte anmelden. Demo: <code>demo</code> / <code>demo123</code></p>
          <label>Benutzername<input required autoComplete="username" value={loginForm.username} onChange={(event) => setLoginForm({ ...loginForm, username: event.target.value })} placeholder="demo" /></label>
          <label>Passwort<input required type="password" autoComplete="current-password" value={loginForm.password} onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })} placeholder="••••••••" /></label>
          {loginError && <p className="form-error" role="alert">{loginError}</p>}
          <button className="primary-button" type="submit"><span>Anmelden</span></button>
          <small className="key-note">Tipp: Mit <code>?token=&lt;128-Bit-Token&gt;</code> im Link wird der Login umgangen.</small>
        </form>
      </main>
    );
  }
  return (
    <main className="shell">
      <aside className="sidebar">
        <a className="brand" href="#monitor"><span className="brand-mark">A</span><span>Alarmmonitor<small>OPERATIONS CENTER</small></span></a>
        <div className="nav-label">WORKSPACE</div>
        {visibleSections.map((key) => <button key={key} className={`nav-item ${section === key ? "active" : ""}`} onClick={() => setSection(key)}><Icon name={key}/>{labels[key]}</button>)}
        <div className="sidebar-bottom"><span className="online-dot"/> Alle Systeme erreichbar<div className="profile"><div className="avatar">{currentUser.username.slice(0, 2).toUpperCase()}</div><span>{currentUser.username}<small>{currentUser.role === "admin" ? "Administrator" : "Benutzer"}</small></span><button className="profile-menu" onClick={doLogout} aria-label="Abmelden" title="Abmelden">⎋</button></div></div>
      </aside>
      <section className="content">
        <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> <strong>{labels[section]}</strong></div><div className="top-actions"><span className="updated">Zuletzt aktualisiert: gerade eben</span><button aria-label="Benachrichtigungen" className="icon-button"><Icon name="bell"/><i/></button><div className="avatar small">{currentUser.username.slice(0, 2).toUpperCase()}</div></div></header>
        <div className="page">
          {section === "monitor" && <>
            <div className="monitor-clock"><p className="eyebrow">{now ? new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(now).toUpperCase() : "LOKALZEIT"}</p><div className="clock-line"><h1>{now ? new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(now) : "--:--:--"}</h1><span>MEZ</span></div><div className="monitor-caption"><span className="online-dot"/> Leitstellen-Monitor <span className="caption-divider">/</span> Alle 24 Geräte verbunden</div></div>
            <div className="section-title alarm-heading monitor-alarm-heading"><div><h2>Alarmierungen</h2><p>{alarms.length} Meldungen im aktuellen Verlauf</p></div></div>
            <div className="alarm-feed">{alarms.map((alarm) => { const categoryColorValue = categoryColor(alarm.category); const signalColor = alarm.subric === "C" || alarm.subric === "D" ? subricColors[alarm.subric] : categoryColorValue; const category = categories.find((item) => item.id === alarm.category); const subricLabel = category?.subricOverrides?.[alarm.subric]?.trim() || subricDefaults[alarm.subric]; return <article className={`alarm-card ${alarm.tone} category-${alarm.category}`} style={{ borderLeftColor: signalColor }} key={alarm.id}><div className="alarm-card-meta"><div className="alarm-badges"><span className={`alarm-ric category-${alarm.category}`} style={{ color: signalColor, backgroundColor: `${signalColor}20`, borderColor: `${signalColor}55` }}><Icon name={category?.icon ?? "other"}/><b>{alarm.ric}</b><span className="ric-loop">{alarm.loop}</span></span><span className="subric-badge" style={{ color: subricColors[alarm.subric], borderColor: `${subricColors[alarm.subric]}66`, backgroundColor: `${subricColors[alarm.subric]}18` }}><span>{subricLabel}</span></span></div><div className="alarm-meta-actions"><time>{alarm.time}</time><button aria-label="Meldung entfernen" onClick={() => removeAlarm(alarm.id)}>×</button></div></div><h3>{alarm.title}</h3><p>{alarm.message.split(/(HM\d+)/).map((part) => part.startsWith("HM") ? `**${part}**` : part)}</p></article>; })}</div>
            <div className="section-title monitor-summary-heading"><h2>Live-Überblick</h2><span className="live-badge"><i/> LIVE</span></div>
            <div className="monitor-stats"><article><span>LK HOL heute</span><strong>{todayAlarms.length}</strong></article><article><span>Feuerwehr heute</span><strong>{todayAlarms.filter((alarm) => alarm.category === "fire").length}</strong></article><article><span>Rettungsdienst heute</span><strong>{todayAlarms.filter((alarm) => alarm.category === "rescue").length}</strong></article><article><span>LK HOL dieses Jahr</span><strong>{thisYearAlarms.length}</strong></article></div>
          </>}
          {section === "adressen" && <>
            <div className="heading"><div><p className="eyebrow">ALARMEMPFANG &amp; ZUORDNUNG</p><h1>RIC-Verwaltung</h1><p className="subtitle">Ordne RICs Kategorien zu. Kategorie-Farbe, Icon und SubRIC-Texte erscheinen auch auf dem Monitor.</p></div><div className="ric-actions"><button className="outline-button" onClick={openNewCategory}><Icon name="plus"/> Kategorie erstellen</button><button className="primary-button" onClick={openNewRic}><Icon name="plus"/><span>RIC hinzufügen</span></button></div></div>
            <label className="ric-search"><span>RICs suchen</span><input type="search" value={ricSearch} onChange={(event) => setRicSearch(event.target.value)} placeholder="RIC, Schleife oder Bemerkung"/><small>{searchedRics.length} Treffer</small></label>
            {ricSearch.trim() ? <div className="ric-search-results">{searchedRics.length ? searchedRics.map(({ category, ric }) => <div className="ric-row search-ric-row" key={`${category.id}-${ric.ric}`}><span className="ric-row-icon" style={{ color: category.color, backgroundColor: `${category.color}20` }}><Icon name={category.icon}/></span><div><strong>{ric.loop}</strong><small>RIC {ric.ric} · {category.name}{ric.note ? ` · ${ric.note}` : ""}</small></div><button className="ric-edit-button" onClick={() => openEditRic(category.id, ric)}>Bearbeiten</button><button className="ric-delete-button" onClick={() => removeRic(category.id, ric.ric)}>Löschen</button></div>) : <div className="ric-empty">Keine passenden RICs gefunden.</div>}</div> : <>
            <div className="ric-tabs" role="tablist" aria-label="RIC-Kategorien">{categories.map((category) => <button key={category.id} role="tab" aria-selected={selectedRicCategory === category.id} className={`ric-tab ${selectedRicCategory === category.id ? "active" : ""}${category.locked ? " locked" : ""}`} style={{ "--category": category.color } as React.CSSProperties} onClick={() => setSelectedRicCategory(category.id)}><Icon name={category.icon}/><span>{category.name}</span>{category.locked && <span className="ric-tab-lock" aria-label="gesperrt"><Icon name="lock"/></span>}<small>{category.rics.length}</small></button>)}</div>
            {categories.filter((category) => category.id === selectedRicCategory).map((category) => <article className="ric-category" style={{ "--category": category.color, "--category-bg": `${category.color}20` } as React.CSSProperties} key={category.id}><div className="ric-category-heading"><span className="ric-category-icon"><Icon name={category.icon}/></span><div><h2>{category.name}</h2><small>{category.rics.length} {category.rics.length === 1 ? "RIC" : "RICs"}</small></div><button
              type="button"
              className="ric-lock-button"
              role="switch"
              aria-checked={!!category.locked}
              aria-label={`Schloss für ${category.name}`}
              onClick={() => toggleCategoryLock(category.id)}
            >
              <Icon name={category.locked ? "lock" : "unlock"}/>
              Schloss
              <span className="ric-lock-track" aria-hidden="true"/>
            </button><button className="category-menu" aria-label={`${category.name} bearbeiten`} onClick={() => openEditCategory(category)}>Bearbeiten</button>{!category.rics.length && <button className="category-delete-button" onClick={() => removeCategory(category.id)}>Löschen</button>}</div><div className="ric-list">{category.rics.length ? category.rics.map((ric) => <div className="ric-row" key={ric.ric}><span className="ric-row-icon"><Icon name={category.icon}/></span><div><strong>{ric.loop}</strong><small>RIC {ric.ric}{ric.note ? ` · ${ric.note}` : ""}</small></div><span className="ric-row-state"><i/> Aktiv</span><button className="ric-edit-button" onClick={() => openEditRic(category.id, ric)}>Bearbeiten</button><button className="ric-delete-button" onClick={() => removeRic(category.id, ric.ric)}>Löschen</button></div>) : <div className="ric-empty">Noch keine RICs in dieser Kategorie.</div>}</div></article>)}
            </>}
          </>}
          {section === "api" && <>
            <div className="heading"><div><p className="eyebrow">ENTWICKLER &amp; INTEGRATIONEN</p><h1>API</h1><p className="subtitle">Verbinde deine Systeme sicher mit dem Alarmmonitor.</p></div><span className="api-version"><i/> API v1.0</span></div>
            <div className="api-banner"><span className="api-banner-icon"><Icon name="api"/></span><div><strong>Deine Schnittstelle ist bereit</strong><p>Nutze deinen API-Schlüssel, um Alarme und Standorte programmatisch abzurufen. Status: {apiHealth ? apiHealth.status === "ok" ? "API online" : `API ${apiHealth.status}` : "prüfe …"} · Bosmon: {apiHealth?.bosmon?.configured ? apiHealth.bosmon.reachable ? "erreichbar" : `nicht erreichbar${apiHealth.bosmon.error ? ` (${apiHealth.bosmon.error})` : ""}` : "nicht konfiguriert (BOSMON_URL setzen)"}</p></div><span className="api-live"><i/> {apiHealth?.status === "ok" ? "ONLINE" : "…"}</span></div>
            <div className="api-grid"><article className="panel key-panel"><div className="panel-heading"><div><p className="eyebrow">ZUGANG</p><h2>API-Schlüssel</h2></div><span className="key-badge">PRIVAT</span></div><p className="panel-copy">Dieser Schlüssel gewährt Zugriff auf deinen Workspace.</p><div className="key-field"><code>am_live_•••••••••••••••••••••••8f2a</code><button aria-label="API-Schlüssel kopieren" onClick={() => { void navigator.clipboard?.writeText("am_live_example_key_8f2a"); setCopied(true); setTimeout(() => setCopied(false), 1800); }}><Icon name={copied ? "check" : "copy"}/>{copied ? "Kopiert" : "Kopieren"}</button></div><button className="outline-button">Schlüssel anzeigen</button><small className="key-note">Erstellt am 12. Dezember 2026 <span>·</span> Zuletzt verwendet vor 4 Minuten</small></article>
              <article className="panel endpoint-panel"><div className="panel-heading"><div><p className="eyebrow">SCHNELLSTART</p><h2>Erste Anfrage</h2></div></div><p className="panel-copy">Rufe alle aktiven Alarme deines Workspaces ab.</p><pre><span>GET</span> {apiBase}/api/v1/alarms<br/><em>Authorization: Bearer</em> AM_API_KEY</pre><a className="text-link docs-link" href="#dokumentation">Zur API-Dokumentation <Icon name="arrow"/></a></article>
            </div>
            <div className="api-grid"><article className="panel endpoint-panel"><div className="panel-heading"><div><p className="eyebrow">BOSMON → ALARMMONITOR</p><h2>Test-Telegramm simulieren</h2></div></div><p className="panel-copy">Sendet ein Test-Telegramm wie von Bosmon (RIC 092108) an den Alarmmonitor und speichert es als Alarm.</p><button className="primary-button" onClick={sendTestTelegram} disabled={apiTesting}><Icon name="bell"/><span>{apiTesting ? "Sende …" : "Test-Telegramm von Bosmon simulieren"}</span></button>{apiTestResult && <p className="panel-copy" style={{ marginTop: 12 }}>{apiTestResult}</p>}</article>
              <article className="panel endpoint-panel"><div className="panel-heading"><div><p className="eyebrow">TELEGRAMM EMPFANGEN</p><h2>Telegramm senden</h2></div></div><p className="panel-copy">Telegramme von Bosmon / FMS an den Alarmmonitor:</p><pre><span>POST</span> {apiBase}/api/v1/telegram<br/><em>Content-Type: application/json</em><br/>{`{ "ric": "092108", "subric": "A", "message": "..." }`}</pre></article>
            </div>
            <div className="section-title endpoint-title"><div><h2>Verfügbare Endpunkte</h2><p>API-Version 1.0 · REST</p></div></div><div className="endpoint-list"><div><code className="method get">GET</code><code>/api/v1/alarms</code><span>Alarme auflisten</span><span className="endpoint-arrow">›</span></div><div><code className="method get">GET</code><code>/api/v1/addresses</code><span>Standorte auflisten</span><span className="endpoint-arrow">›</span></div><div><code className="method get">GET</code><code>/api/v1/devices</code><span>Geräte auflisten</span><span className="endpoint-arrow">›</span></div><div><code className="method get">GET</code><code>/api/v1/health</code><span>Status + Bosmon-Erreichbarkeit</span><span className="endpoint-arrow">›</span></div><div><code className="method get">GET</code><code>/api/v1/telegram</code><span>Telegramm von Bosmon (Query-Parameter)</span><span className="endpoint-arrow">›</span></div><div><code className="method get">POST</code><code>/api/v1/telegram</code><span>Telegramm von Bosmon (JSON oder Text)</span><span className="endpoint-arrow">›</span></div><div><code className="method get">POST</code><code>/api/v1/bosmon</code><span>Test-Telegramm an Bosmon senden</span><span className="endpoint-arrow">›</span></div></div>
          </>}
          {section === "benutzer" && currentUser?.role === "admin" && <>
            <div className="heading"><div><p className="eyebrow">ZUGRIFF &amp; ROLLEN</p><h1>Benutzerverwaltung</h1><p className="subtitle">Nur Admins sehen diese Ansicht. Jeder Benutzer hat ein eigenes 128-Bit-Token — mit <code>?token=…</code> im Link wird der Login umgangen.</p></div></div>
            {users.some((user) => user.username.toLowerCase() === "demo") && <p className="panel-copy">Hinweis: Der Demo-User wird gelöscht, sobald der erste echte Benutzer erstellt wird.</p>}
            <div className="api-grid">
              <article className="panel">
                <div className="panel-heading"><div><p className="eyebrow">NEUER BENUTZER</p><h2>Benutzer erstellen</h2></div></div>
                <form className="user-form" onSubmit={createUser}>
                  <label>Benutzername<input required minLength={3} value={userForm.username} onChange={(event) => setUserForm({ ...userForm, username: event.target.value })} placeholder="z. B. max" /></label>
                  <label>Passwort<input required type="password" minLength={6} value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} placeholder="mind. 6 Zeichen" /></label>
                  <label>Rolle<select value={userForm.role} onChange={(event) => setUserForm({ ...userForm, role: event.target.value as "admin" | "normal" })}><option value="normal">Normal</option><option value="admin">Admin</option></select></label>
                  {userError && <p className="form-error" role="alert">{userError}</p>}
                  {userNotice && <p className="panel-copy">{userNotice}</p>}
                  <button className="primary-button" type="submit"><Icon name="plus"/><span>Benutzer erstellen</span></button>
                </form>
              </article>
              <article className="panel">
                <div className="panel-heading"><div><p className="eyebrow">BESTEHENDE BENUTZER</p><h2>{users.length} {users.length === 1 ? "Benutzer" : "Benutzer"}</h2></div></div>
                <div className="user-list">
                  {users.map((user) => (
                    <div className="user-row" key={user.id}>
                      <div><strong>{user.username}</strong><small>{user.role === "admin" ? "Admin" : "Normal"} · erstellt {new Date(user.createdAt).toLocaleDateString("de-DE")}</small></div>
                      <div className="user-token"><code>{user.token}</code><button type="button" onClick={() => { void navigator.clipboard?.writeText(user.token); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Icon name={copied ? "check" : "copy"}/>{copied ? "Kopiert" : "Kopieren"}</button></div>
                      <div className="user-actions">
                        <select aria-label={`Rolle von ${user.username}`} value={user.role} onChange={(event) => void patchUser(user.id, { role: event.target.value })}>
                          <option value="normal">Normal</option>
                          <option value="admin">Admin</option>
                        </select>
                        <button type="button" onClick={() => void patchUser(user.id, { regenerateToken: true })}>Token erneuern</button>
                        <button type="button" onClick={() => void deleteUser(user.id, user.username)}>Löschen</button>
                      </div>
                    </div>
                  ))}
                  {!users.length && <p className="panel-copy">Noch keine Benutzer geladen.</p>}
                </div>
              </article>
            </div>
          </>}
          <footer>Alarmmonitor <span>·</span> Version 0.1.0 <span className="footer-right">Alle Zeiten in MEZ</span></footer>
        </div>
      </section>
      <nav className="mobile-nav" aria-label="Hauptnavigation">{visibleSections.map((key) => <button key={key} className={`mobile-nav-item ${section === key ? "active" : ""}`} onClick={() => setSection(key)} aria-current={section === key ? "page" : undefined}><Icon name={key}/><span>{labels[key]}</span></button>)}</nav>
      {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><section className="form-modal" role="dialog" aria-modal="true" aria-labelledby="form-modal-title"><div className="modal-heading"><div><p className="eyebrow">{modal === "alarm" ? "MONITOR" : "RIC-VERWALTUNG"}</p><h2 id="form-modal-title">{modal === "alarm" ? "Alarmierung erfassen" : modal === "ric" ? editingRic ? "RIC bearbeiten" : "RIC erstellen" : editingCategoryId ? "Kategorie bearbeiten" : "Kategorie erstellen"}</h2></div><button className="modal-close" aria-label="Schließen" onClick={closeModal}>×</button></div><form onSubmit={modal === "ric" ? addRic : modal === "alarm" ? addAlarm : addCategory}>
        {modal === "ric" ? <><label>Kategorie<select required value={ricForm.category} onChange={(event) => setRicForm({ ...ricForm, category: event.target.value })}>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label>RIC<input required inputMode="numeric" value={ricForm.ric} onChange={(event) => setRicForm({ ...ricForm, ric: event.target.value })} placeholder="z. B. 092108"/></label><label>Schleife<input required value={ricForm.loop} onChange={(event) => setRicForm({ ...ricForm, loop: event.target.value })} placeholder="z. B. DLK FF Holzminden"/></label><label>Bemerkung<textarea rows={3} value={ricForm.note} onChange={(event) => setRicForm({ ...ricForm, note: event.target.value })} placeholder="Optionale Bemerkung"/></label></> : modal === "alarm" ? <><label>Kategorie<select required value={alarmForm.category} onChange={(event) => { const next = categories.find((category) => category.id === event.target.value); setAlarmForm({ ...alarmForm, category: event.target.value, ric: next?.rics[0]?.ric ?? "" }); }}>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label>RIC und Schleife<select required value={alarmForm.ric} onChange={(event) => setAlarmForm({ ...alarmForm, ric: event.target.value })}><option value="">RIC auswählen</option>{categories.find((category) => category.id === alarmForm.category)?.rics.map((ric) => <option value={ric.ric} key={ric.ric}>{ric.ric} · {ric.loop}</option>)}</select></label><label>SubRIC<select value={alarmForm.subric} onChange={(event) => setAlarmForm({ ...alarmForm, subric: event.target.value as Subric })}>{(["A", "B", "C", "D"] as Subric[]).map((letter) => <option key={letter} value={letter}>{letter} · {subricDefaults[letter]}</option>)}</select></label><label>Stichwort<input required value={alarmForm.title} onChange={(event) => setAlarmForm({ ...alarmForm, title: event.target.value })} placeholder="z. B. H0 DLK"/></label><label>Meldung<textarea required rows={5} value={alarmForm.message} onChange={(event) => setAlarmForm({ ...alarmForm, message: event.target.value })} placeholder="Vollständiger Meldungstext"/></label></> : <><label>Name<input required value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} placeholder="Kategoriename"/></label><label>Farbe<div className="color-input"><input aria-label="Kategoriefarbe" type="color" value={categoryForm.color} onChange={(event) => setCategoryForm({ ...categoryForm, color: event.target.value })}/><code>{categoryForm.color.toUpperCase()}</code></div></label><fieldset className="subric-overrides"><legend>SubRIC-Texte überschreiben <small>Leer lassen für Standard-Belegung</small></legend>{(["A", "B", "C", "D"] as Subric[]).map((letter) => <label key={letter}><span>{letter}</span><input value={categoryForm.subricOverrides[letter] ?? ""} onChange={(event) => setCategoryForm({ ...categoryForm, subricOverrides: { ...categoryForm.subricOverrides, [letter]: event.target.value } })} placeholder={subricDefaults[letter]}/></label>)}</fieldset><label>Bemerkung<textarea rows={3} value={categoryForm.note} onChange={(event) => setCategoryForm({ ...categoryForm, note: event.target.value })} placeholder="Optionale Bemerkung"/></label></>}
        {formError && <p className="form-error" role="alert">{formError}</p>}<div className="modal-actions"><button type="button" className="outline-button" onClick={closeModal}>Abbrechen</button><button type="submit" className="primary-button">{modal === "alarm" ? "Alarmierung speichern" : modal === "ric" ? editingRic ? "Änderungen speichern" : "RIC erstellen" : editingCategoryId ? "Änderungen speichern" : "Kategorie erstellen"}</button></div>
      </form></section></div>}
    </main>
  );
}
