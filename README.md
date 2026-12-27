# Alarmmonitor

Eigenständiges Next.js-Projekt für eine Alarmmonitor-Übersicht mit REST-API
und Bosmon-Anbindung.

## Starten

```bash
npm install
npm run dev
```

Danach unter [http://localhost:3000](http://localhost:3000) öffnen.

In Plesk den Modus `Production` und die Startdatei `App.js` einstellen.
Nach dem Ausrollen eines neuen Stands im App-Verzeichnis `npm ci` und
`npm run build` ausführen und die App in Plesk neu starten.

## Login & Benutzerverwaltung

- Start-Login: **demo / demo123** (Admin). Sobald der erste echte Benutzer
  angelegt wird, wird der Demo-User automatisch gelöscht.
- Rollen: `admin` (sieht die Benutzerverwaltung) und `normal` (sieht sie nicht).
- Jeder Benutzer hat ein eigenes **128-Bit-Token** (32 hex Zeichen). Mit
  `?token=<Token>` im Link wird der Login umgangen
  (z. B. `http://localhost:3000/?token=…`).
- Passwörter werden mit scrypt gehasht, Sessions als httpOnly-Cookie
  (`am_session`, 7 Tage). Daten in `data/users.json` und `data/sessions.json`.

## API

Die API läuft unter `/api/v1/*` und nutzt Bearer-Authentifizierung
(`Authorization: Bearer <key>` oder `X-API-Key`). Der Standard-Schlüssel
ist `am_live_example_key_8f2a` (über `API_KEYS` in `.env.local` änderbar).

| Methode | Pfad | Beschreibung |
|---|---|---|
| GET | `/api/v1/health` | Status + Bosmon-Erreichbarkeit (ohne Auth) |
| GET | `/api/v1/alarms` | Alarme auflisten (`?ric=&category=&subric=&since=&limit=`) |
| POST | `/api/v1/alarms` | Alarm anlegen, wird an Bosmon weitergeleitet |
| GET | `/api/v1/alarms/:id` | Einzelnen Alarm abrufen |
| DELETE | `/api/v1/alarms/:id` | Alarm löschen |
| POST | `/api/v1/telegram` | Telegramm empfangen (JSON oder reiner Text) |
| GET | `/api/v1/rics` | RIC-Kategorien auflisten |
| POST | `/api/v1/rics` | RIC zu einer Kategorie hinzufügen |
| GET | `/api/v1/addresses` | Adressen auflisten |
| POST | `/api/v1/addresses` | Adresse anlegen |
| GET | `/api/v1/devices` | Geräte auflisten |
| GET | `/api/v1/bosmon` | Bosmon-Status (Konfiguration, Ping, letzte Weiterleitung) |
| POST | `/api/v1/bosmon` | Test-Telegramm an Bosmon senden |

Daten werden als JSON-Dateien in `data/` gespeichert (wird beim ersten
Start angelegt).

### Telegramm an Bosmon senden

```bash
curl -X POST http://localhost:3000/api/v1/telegram \
  -H "Authorization: Bearer am_live_example_key_8f2a" \
  -H "Content-Type: application/json" \
  -d '{"ric":"092108","subric":"A","title":"H0 DLK","message":"Tragehilfe DLK Holzminden Schlüterstraße 1"}'
```

Oder als reiner Text:

```bash
curl -X POST http://localhost:3000/api/v1/telegram \
  -H "Authorization: Bearer am_live_example_key_8f2a" \
  -H "Content-Type: text/plain" \
  --data "092108 A H0 DLK Tragehilfe Holzminden Schlüterstraße 1"
```

## Bosmon einbinden (Telegramme kommen von Bosmon)

Die Telegramme kommen **von Bosmon** zum Alarmmonitor. In Bosmon die
Schnittstelle / den Alarmempfang auf den Alarmmonitor zeigen lassen:

- URL: `http://<alarmmonitor-host>:3000/api/v1/telegram`
  (Alias: `/api/v1/bosmon/telegram`)
- Methode: `POST`, `Content-Type: application/json`
- Header: `Authorization: Bearer <API-Schlüssel>`
- Payload: `{ "ric": "092108", "subric": "A", "title": "...", "message": "..." }`

Alternativ per GET mit Query-Parametern:
`/api/v1/telegram?ric=092108&subric=A&message=...&api_key=<key>`

Der Alarmmonitor speichert jedes Telegramm als Alarm. Eine Rücksendung an
Bosmon ist standardmäßig aus (sonst würde Bosmon sich selbst anpingen);
mit `BOSMON_FORWARD=true` in `.env.local` wird jeder Alarm zusätzlich an
`BOSMON_URL + BOSMON_ENDPOINT` weitergeleitet. Der Status der Weiterleitung
steht im Alarm (`bosmon.status`: `sent`, `error` oder `not_configured`)
und unter `GET /api/v1/bosmon`.

Prüfen: `GET /api/v1/health` zeigt `bosmon.reachable: true`, wenn der
Bosmon-Server unter `BOSMON_URL` erreichbar ist.
