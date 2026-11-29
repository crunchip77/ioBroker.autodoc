# AutoDoc — TODO

Arbeitsliste: **offen oben**, Erledigtes nur als Kurzüberblick. **Warum** und Architektur: [PLAN.md](PLAN.md). **Nutzer-Changelog:** [README.md](README.md). **Release/Checker-Details:** [CONTRIBUTING.md](CONTRIBUTING.md).

Stand **2026-11-28**, Version **`0.9.48`**. Alltag **`dev`** → nach geprüftem Stand **`main`** → später npm/Listen ([CONTRIBUTING](CONTRIBUTING.md#maintainer-checklist-release-order)).

| Datei | Rolle |
| ----- | ----- |
| **TODO.md** | Checkboxen, aktuelle Issues/PRs, nächste Pakete |
| **[PLAN.md](PLAN.md)** | Vision, Festlegungen, Architektur, Ideen |
| **[README.md](README.md)** | Nutzer + Changelog |
| **[CONTRIBUTING.md](CONTRIBUTING.md)** | Release-Reihenfolge, Checker-Codes, Dependabot |

---

## Inhaltsverzeichnis

1. [Offen — Überblick](#offen-ueberblick)
2. [Prozess: Listen, Bot, PRs](#prozess)
3. [Nächste Features](#naechste-features)
4. [Zurückgestellt](#zurueckgestellt)
5. [Optional](#optional)
6. [Bewusst weggelassen](#bewusst-weggelassen)
7. [Erledigt (Kurz)](#erledigt)

---

<a id="offen-ueberblick"></a>

## 1. Offen — Überblick

| Thema | Status | Wo |
| ----- | ------ | --- |
| **npm** `iobroker.autodoc` **0.9.48** + Provenance | ✅ | CONTRIBUTING Release-Checkliste |
| **latest**-Liste (`sources-dist.json`) | ✅ Eintrag **`autodoc`** vorhanden | kein W4001-Nachbau |
| **stable**-Liste | ⬜ zurückgestellt (zu wenige Tester) | [#74](https://github.com/crunchip77/ioBroker.autodoc/issues/74) — **nicht** manuell schließen |
| **Checker-Bot** | 🟡 prüfen, nicht blind abhaken | [#65](https://github.com/crunchip77/ioBroker.autodoc/issues/65) |
| **`pull_request_target`** | ✅ Workflow `pull_request` | [#66](https://github.com/crunchip77/ioBroker.autodoc/issues/66) |
| **Bot-PR Auto-Merge Dependabot** | ✅ gemerged | [PR #75](https://github.com/crunchip77/ioBroker.autodoc/pull/75) |
| **Dependabot** mermaid-cli 11.17.1 | ✅ gemerged | [PR #83](https://github.com/crunchip77/ioBroker.autodoc/pull/83) |
| **Plattform** (Context-Pack → `sendTo` → React → `system.ai` → …) | ⬜ nacheinander | [§ 3](#naechste-features), [PLAN](PLAN.md#plattform-ki-mcp-2026-11) |
| **React-Instanz** | 🟡 Tabs live; Rest Cutover / i18n-Merge | [§ 3.2](#admin-react) |
| **js-controller 8 / Min. 7.2.5** | 🟡 Min. gesetzt; `help` da; Rest 8.x | [§ 3.3](#js-controller-8) |
| **CI `@iobroker/testing`** | ✅ **6.3.4** auf `dev` und `main` | [§ 3.4](#iobroker-testing-ci) |
| **Backup / KI-Skript B** | ⬜ bewusst später | [§ 4](#zurueckgestellt) |
| **Kapitel-DnD** | ✅ in `ChapterLayout` | [PLAN Custom Templates](PLAN.md#custom-templates-detail) |

---

<a id="prozess"></a>

## 2. Prozess: Listen, Bot, PRs

> **Regel:** Bot-Issues sind **kein** Feature-Backlog. Jede Meldung einzeln bewerten. Codes und Ausnahmen: **CONTRIBUTING**. Produktideen bleiben in PLAN/TODO, nicht als GitHub-Issue duplizieren (außer echte Bugs/Nutzer-Tickets).

### Listen (`ioBroker.repositories`)

- [x] **latest:** `autodoc` steht in [`sources-dist.json`](https://github.com/ioBroker/ioBroker.repositories/blob/master/sources-dist.json) (Stand 2026-11-28). Historie: PR **#5978** gemerged, zwischenzeitlich wieder raus (Checker als „neu“), **wieder drin**.
- [ ] **stable:** erst bei genug Testern. Aktuelles Bot-Ticket: **[#74](https://github.com/crunchip77/ioBroker.autodoc/issues/74)** (0.9.48). **[#54](https://github.com/crunchip77/ioBroker.autodoc/issues/54)** ist **erledigt/alt** (0.9.46). Bot-Text: **Issue nicht schließen** — sonst kommt ein neues; Begründung als **Kommentar**.
- [ ] Neuer **latest**-PR nur, wenn der Eintrag **wirklich fehlt**. Checker **W4001** dann erwarten, nicht „trotz altem Merge“.

### ioBroker-Bot (Checker / Service)

Offen:

- [ ] **[#65](https://github.com/crunchip77/ioBroker.autodoc/issues/65)** Checker — nicht die ganze Liste als TODO übernehmen:
  - **E0036** `@iobroker/testing` **^6.3.4** auf `main` — `@iobroker-bot recheck`.
  - **W5604 / W5605 / W5606** Mermaid-i18n: Auto-Host-Keys entfernt, Hilfe-Text in allen `admin/i18n`-Sprachen — `recheck` nach Push auf `main`.
  - **W5042** `puppeteer`: **bewusst** `optionalDependencies` — **nicht** nach `dependencies` schieben ([CONTRIBUTING](CONTRIBUTING.md#optional-puppeteer-mermaid-cli)).
  - **W8004** Bot-PR **#75** — ✅ gemerged (`pull_request` statt `pull_request_target`).
  - **S4047** = Hinweis **stable** — gleiche Entscheidung wie [#74](#prozess).
  - Vor späterem **Produkt-Merge `dev`→`main`:** Widget-Keys in `admin/i18n` sind nur **en/de/fr** vollständig (`src-admin`); sonst W5604.
- [x] **[#66](https://github.com/crunchip77/ioBroker.autodoc/issues/66)** `pull_request_target` — erledigt mit PR **#75**.

Nach Fixes: im Issue **`@iobroker-bot recheck`** oder **`recreate`**. Issues **nicht** „leer schließen“, um die Liste sauber zu machen.

### Dependabot / Bot-PRs

- [x] [PR #75](https://github.com/crunchip77/ioBroker.autodoc/pull/75) — Auto-Merge / `pull_request` (Nachfolger von **#67**).
- [x] [PR #83](https://github.com/crunchip77/ioBroker.autodoc/pull/83) — `mermaid-cli` **11.16.0 → 11.17.1**.
- Majors **mermaid-cli 12** / **puppeteer 25:** schließen bzw. ignorieren, bis [CONTRIBUTING — Peer-Lock](CONTRIBUTING.md#optional-puppeteer-mermaid-cli) bewusst aufgehoben wird (bereits geschehen: PRs **#73**, **#80**).

Feature-PRs: kurz, nur der Diff — [.cursor/rules/concise-pr-and-comments.mdc](.cursor/rules/concise-pr-and-comments.mdc). Arbeit auf **`dev`**.

### Release (jedes npm)

Vollständige Reihenfolge: [CONTRIBUTING — Maintainer checklist](CONTRIBUTING.md#maintainer-checklist-release-order). Kurz: Tests → `main` → Tag/`deploy` (Provenance) → GitHub Release → `dev` sync. **`npm publish` allein ist unvollständig.**

- [x] Trusted Publishing / **E2008** ab **0.9.48**
- [ ] Checker ohne **vermeidbare** Errors; **W5042** bleibt dokumentiert

---

<a id="naechste-features"></a>

## 3. Nächste Features (Reihenfolge)

Ein Paket nach dem anderen. Begründung: [PLAN — Plattform](PLAN.md#plattform-ki-mcp-2026-11). **Nicht bauen:** eigener MCP-Server, zweites Chat-UI. Controller-Minimum: [§ 3.3](#js-controller-8).

<a id="plattform-2026-11"></a>

### 3.1 Plattform-Anschluss

- [x] **1 — Context-Pack** — `autodoc-context.json` unter `/files/` (Inventar-Kurz, Delta, Raum-/Gäste-Kurz, Forum-Karte, Lücken). `autodoc-latest.json` bleibt Vollmodell.
- [x] **2 — `sendTo`-API** — `getContextPack`, `getExportMeta`, `getRoomBrief` (neben `generateNow` / `cancelScriptSourceAi` / `getStatus` / `getForumCard`).
- [x] **3 — `sendTo`-Absender** — `generateNow` nur mit Gruppenrecht **object.write** (`obj.user`). Minimum js-controller **≥ 7.2.5**.
- [x] **4 — React-Instanz (erste Scheibe)** — `InstanceConfig`-Tabs; jsonConfig-Hülle. Rest [§ 3.2](#admin-react).
- [x] **5 — KI über `system.ai` / `@iobroker/ai-core`** — Credential `system` \| `manual`; bestehende Provider bleiben. AutoDoc bleibt Batch-Doku. (`@iobroker/ai-gui` / Cutover extra)
- [x] **6 — Skript-KI** — Kommentar/`common.desc` zuerst; `common.source` nur Lücken. Blockly/Rules nur Name. Variante B weiter an Backup.
- [x] **7 — Geräte** — Device Manager (`common.role` am Kanal) / `@iobroker/type-detector` **Best Effort**; Enums bleiben die Mitgliedschaft.
- [x] **8 — `common.custom.autodoc`** — Admin-Objekt-Reiter (jsonCustom `autodoc.N`); `roomNotes`/`adapterNotes` bleiben Fallback. Notfall-Kurzzeilen als Liste mit **+**. Userdata/Aliase: Notiz in der Beschreibungsspalte.

<a id="admin-react"></a>

### 3.2 Admin-UI — React *(Zielbild)*

jsonConfig bleibt bis Cutover die laufende UI. [PLAN](PLAN.md#admin-ui-react-zielbild).

- [x] Instanz-Ansicht in React (Tabs analog heute) — `InstanceConfig`, jsonConfig nur noch Hülle + hidden natives + `aiApiKey` password
- [x] Kapitel-Listen in jsonConfig (`type: custom`, Admin 8 `guiApi: 2`) — Reihenfolge/Sichtbarkeit ohne JSON-Textfelder; `native` bleibt JSON-String
- [x] Custom-Markdown-Abschnitte als Formular (gleiche `native`-JSON-String)
- [ ] Cutover: `adminUI.config` bleibt `json` (Admin kennt kein `react`); natives weiter dieselben Keys, Kapitel weiter JSON-Strings
- [x] `@iobroker/ai-gui` **nicht** einbinden — Paket ist der **Editor-Chat** (Admin/javascript/vis-2), kein Credential-Formular. AutoDoc bleibt Batch-Doku (PLAN: kein zweites Chat). Zugang: `system.ai` + jsonConfig-password.
- [ ] **Später (nach Rest):** Instanz-Anbieter-Block weg (`ai_cred_manual` / Ollama-Mistral-Groq-Claude in autodoc.0). Übrig: **Aus** | **System-KI**, optional Modell/Timeout. Nicht still `system.ai` erben.
- [x] Generate-Status in jsonConfig (`type: custom`) — Instanz per `sendTo`, nicht fest `autodoc.0`
- [x] Adapter-/Raum-Notizen und Ausblend-Listen in jsonConfig (`type: custom`) — gleiche native-Arrays
- [x] HTML-Schrift/CSS als React-Widget (Vorschau + Presets; `htmlFontStack` / `htmlExtraCss`)
- [x] Tab „Meine Dokumentation“: Projekt/Gäste/Mermaid/Kurzzeilen als `ManualDocs` (gleiche native-Felder)
- [x] Tab „Erweitert“: Filter/URL/Score/PDF als `AdvancedSettings`
- [x] Restliche Instanz-Tabs als Custom-Widgets (Basic, Forum-Karte, HTML-Aussehen, Notify, KI; API-Key bleibt jsonConfig-password)
- [x] i18n: Widget-Keys nach `admin/i18n` mergen (`copy-admin-custom.js`)
- [ ] Nicht im selben Schritt: MCP-Server, Asset-Upload

Reihenfolge: **nach** Context-Pack/`sendTo`, **vor/mit** `system.ai`.

<a id="js-controller-8"></a>

### 3.3 js-controller 8 und Minimum

Quelle: [CHANGELOG master](https://github.com/ioBroker/ioBroker.js-controller/blob/master/CHANGELOG.md). Adapter-Minimum **`>= 7.2.5`** (stable; 6.x raus). Controller **8** bleibt Beta.

- [x] **Minimum ≥ 7.2.5** — `sendTo`-User und system.ai-Credentials. Nicht wegen 8-Beta.
- [x] **`common.supportedMessages.help`** — Flag + `sendTo help` (`lib/sendToHelp.js`). Assistenten lesen das ab **js-controller 8**; 7.2.5 ignoriert das Flag, der Befehl geht trotzdem.
- [ ] **`exportPath`:** jsonConfig `diskSelector`, wenn Admin 8 + Controller 8 das Feld anbieten.
- [ ] Host-Fixes ohne Adapter-Code: `writeFile`/`readDir`-Meta, Datei-ACL für Nicht-Admins (`/files/`).
- [ ] Backup-Verschlüsselung merken, wenn KI-B/Backitup kommt.

<a id="iobroker-testing-ci"></a>

### 3.4 CI: `@iobroker/testing` (merken)

Telegram-Hinweis 2026-11-29 (Community): bei **neuen Releases** CI bricht, wenn die Testhilfen zu alt sind. Klarstellung: Ziel ist **`@iobroker/testing@6.3.4`** und (wo genutzt) **`@iobroker/legacy-testing@4.0.7`** — nicht auf 6.3.3 „stehen bleiben“. Ältere Adapter-Linien (5.x) sollen mitziehen, nicht auf 5.x-testing bleiben.

AutoDoc auf `dev`: **`@iobroker/testing@^6.3.4`**. Kein `legacy-testing`. 6.3.4 ruft `setup first` nach, weil js-controller 8 (`dev` in den Integrationstests) kein `iobroker.json` mehr per Install-Skript anlegt.

---

<a id="zurueckgestellt"></a>

## 4. Zurückgestellt

### Backup / ioBroker.backitup + KI-Skript Variante B

Kein kurzfristiger Bau. Nutzen erst nach Resonanz aus **latest**/Forum. [PLAN](PLAN.md#ki-skript-festlegung).

- Archive typisch **`*.tar.gz`** ([ioBroker.backitup](https://github.com/simatec/ioBroker.backitup)), nicht nur ZIP.
- Zugriff: lesbarer Pfad (Mount) oder lose `sendTo` an Backitup (`list` / `getSystemInfo` — gegen aktuelle Version prüfen). Keine Cloud-Zugänge in AutoDoc duplizieren.
- KI-B: gleiche Pipeline wie A, Quelle = Archiv.

### Custom Templates — DnD

Erledigt in `ChapterLayout` (ziehen/Pfeile). Kapitel ausblenden/Reihenfolge/Presets/PDF sind **fertig**.

---

<a id="optional"></a>

## 5. Optional (kein Muss)

- Weitere Diagnose-Signale in `lib/diagnosisSnapshot.js` — nur bei tragfähigen Daten (wie Node heute).
- Quick-Start: weitere Caps/i18n (`lib/quickStartGuide.js`).
- Wiki `docs/user-guide/`: weitere Sprachen (EN/DE + Screenshots sind da).
- Forum-Karte: optionales Template „nur System“-HTML — Button in der Instanz reicht.
- Onboarding: ein Satz bei **großen** Inventar-Deltas (heute bewusst ohne).
- js-controller 8: [§ 3.3](#js-controller-8) (`diskSelector`, Datei-ACL). Min. ist **7.2.5**.

---

<a id="bewusst-weggelassen"></a>

## 6. Bewusst weggelassen

- Ungefilterte Gesamtgraphen (Skript/State ohne Limit)
- Automatischer Host-Instanz-Mermaid-Graph (Host-Karten reichen)
- Vollständiges AST/Code-Parsing aller Skripte live
- REST-API / Webhooks, Mobile App, Alexa/Google, Analytics, Kollaboration
- Eigener **MCP-Server** (Admin-`/mcp` und `iobroker.mcp` lesen Dateien + `sendTo`)
- Asset-Upload-Galerie / eigener HTTP-Asset-Server (Medien: URLs + kleine SVG)

---

<a id="erledigt"></a>

## 7. Erledigt (Kurz)

Einzelne Checkbox-Historie liegt im **Git** und im **README-Changelog**. Hier nur Meilensteine:

| Bereich | Stand |
| ------- | ----- |
| Phasen 1–4, Profile, i18n EN/DE/FR, Multihost, QR, Forum-Karte | ✅ |
| KI Variante A (`aiAnalyzeScriptSources`), Provider-Tab `hidden` | ✅ |
| Custom Templates: Hide/Order JSON, Presets, Custom-Sections, User/Onboarding-Order | ✅ |
| 5.x.1 Hybrid-Notfall, 5.x.2 Quick Start, Mermaid SVG/mmdc (manuell, **opt-in**; Auto-Host-Graph entfernt) | ✅ |
| PDF 0.9.33, States nur Platzhalter ab 0.9.39, exportHashes | ✅ |
| Dokumentations-Score dreiteilig, Admin-MD Diagnose | ✅ |
| Phase B Doku-UX, Delta-UX, Automatisierung im Überblick | ✅ **0.9.48** |
| npm + GitHub Releases + Provenance | ✅ **0.9.48** |
| Checker-Runde **#60** (E4052, E6034, CI Node 26) | ✅ geschlossen |
