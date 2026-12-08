# Tally

Customizable counter and goal tracker for everyday use and live streaming.

**Phase 1 status: shared UI frame only.** The centre panel is intentionally
empty; no counting, gauges, history, roulette, timers, OBS communication or
external integrations are implemented. See “Not implemented” below.

## Structure

```
Tally/
├─ MAIN_UI/          portable common UI (header, drawers, settings, i18n, styles)
├─ TOOL_CONFIG/      Tally name, id, logo glyph, accent, action ids, Tally wording
├─ TOOL_UI/          tool-specific UI slot — empty in Phase 1
├─ TOOL_CORE/        tool logic — no code in Phase 1
├─ tests/            unit, contract and portability checks
├─ index.html        host page (links MAIN_UI/styles/index.css)
├─ main.js           host entry: createMainUI(TOOL_CONFIG).mount(#app)
└─ package.json
```

Dependency direction is `host + TOOL_CONFIG → MAIN_UI`. `MAIN_UI` imports no
tool folder and contains no tool name, colour or action id.

## Run

```bash
npm ci          # or: npm install
npm run dev     # http://localhost:5173
npm run build
npm test        # node --test (jsdom)
```

## What Phase 1 provides

* 56 px header: hamburger | `#` logo | Tally | other tools | space | JA | theme | gear.
* Light/dark themes from shared CSS variables, persisted.
* Five languages (ja, en, ko, zh-Hans, es) detected from `navigator.language`,
  switchable from the header and the right drawer, persisted.
* Left drawer: operations menu (broadcast mode, OBS URL, remote window — all
  disabled with reasons) → settings → key bindings, broadcast display, sound,
  animations, integrations. Back returns one level; Esc / overlay / × close.
* Key bindings: real key capture, single keys, Ctrl/Alt/Shift/Meta, numpad,
  duplicate rejection, per-action clear, restore defaults, global on/off,
  typing/IME/repeat suppression, persistence.
* Right drawer: display settings — language, theme, tool-registered sections
  (none for Tally yet), privacy entry point (unpublished).
* Broadcast background/panel applied to the shared frame; everything that needs
  tool content is stored and marked “not connected”.
* Other tools link resolved from `TOOL_CONFIG.links.toolsHubUrl`; while empty it
  reports “not published” and never navigates.
* `?obs=true` display-only frame with an exit control.
* Empty shared footer insertion slot (no label, no empty ad card, no script).

## Not implemented (explicit)

| Item | State |
| --- | --- |
| Counter increment/decrement, custom steps, reset, undo | Not implemented |
| Goal gauge, title editing, history, completion effects | Not implemented |
| Central tool preview or dummy counter | Not created by design |
| Broadcast mode launch, OBS URL copy, remote window | Disabled, “not connected” |
| OBS / remote / trigger transport (`?remote`, `?trigger`) | Not implemented |
| Text colour/size/shadow/standby/auto-hide effect on content | Values stored only, not applied |
| Integrations, gift links, billing | Not implemented, no contracts |
| Global hotkeys outside the browser | Not possible on the web |
| Accounts, cross-device sync, PWA, ads | Not implemented |
| Privacy policy text | Not written (entry point only) |
| Tools Hub list page | Separate repository, not part of this project |

## Checks

`npm test` runs the node test suite (key normalisation, i18n key parity, store
persistence/corruption, MAIN_UI purity/structure, jsdom portability boot with a
different tool configuration). Browser-width and screenshot checks are recorded
in the Phase 1 report delivered with this branch.
