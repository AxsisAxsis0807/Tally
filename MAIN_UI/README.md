# MAIN_UI — shared common UI

The official, tool-independent UI frame: header, drawers, settings screens,
key registration, language, theme and persistence.

Every tool keeps its own GitHub repository. To use this UI in another tool,
copy this folder and pass a different configuration — no tool-specific code is
required, and none is included.

```
MAIN_UI/
├─ index.js                  public entry: createMainUI(config).mount(el)
├─ components/
│  ├─ header.js              fixed header + language menu
│  ├─ drawer.js              shared left/right drawer (nav stack, focus trap, Esc)
│  ├─ menu-list.js           drawer menu rows
│  ├─ controls.js            setting field primitives
│  ├─ toast.js               polite status region
│  ├─ stage.js               empty centre panel + footer slot + backgrounds
│  ├─ menu-drawer.js         left hierarchy (operations, settings pages)
│  ├─ general-drawer.js      right drawer (display settings)
│  └─ settings/              keybinds, broadcast, sound, animation, integrations, general
├─ core/
│  ├─ dom.js  storage.js  store.js  i18n.js  theme.js
│  ├─ keys.js                key normalisation, formatting, typing suppression
│  ├─ keybind-manager.js     bindings, conflict detection, persistence
│  └─ a11y.js                focus trap
├─ i18n/                     ja, en, ko, zh, es shared dictionaries
├─ styles/                   tokens, base, header, drawer, settings, responsive
├─ assets/                   shared static assets (icons are inline SVG)
└─ README.md
```

## Dependencies

None at runtime. Plain ES modules, DOM APIs and CSS. The host project only
needs its own build/dev server (this repository uses Vite `^7.1.3` and jsdom
`^26.1.0` for tests — see `package.json` / `package-lock.json`).

## Host contract

```js
import { createMainUI } from './MAIN_UI/index.js';

const ui = createMainUI({
  tool: { id: 'tally', name: 'Tally', logoText: '#', accentColor: '#FBBF24' },
  storage: { namespace: 'tally', version: 1 },   // -> tally:mainui:v1
  links: { toolsHubUrl: '' },                    // empty -> "not published"
  actions: [
    { id: 'increment', labelKey: 'tool.action.increment', defaultKeys: ['ArrowUp'] },
  ],
  strings: { ja: { 'tool.action.increment': '増やす' }, en: { /* ... */ } },
  generalSettings: [],                           // see below
  slots: { tool: (el) => {}, footer: (el) => {} },
});

ui.mount(document.getElementById('app'));
```

* `tool.accentColor` becomes `--mui-accent`; `logoText` is the glyph (default `#`).
* `actions` are definitions only. Without a `handler` a bound key reports
  “not connected”; `MAIN_UI` never implements counting.
* `defaultKeys` use the canonical ids produced by `core/keys.js`
  (`ArrowUp`, `Ctrl+Shift+KeyK`, `Numpad1`, …).
* `strings` are merged over the shared dictionaries for that language.

### Registering tool display settings (right drawer)

```js
generalSettings: [{
  id: 'history',
  title: 'History',                                  // or titleKey: 'tool.history'
  render(container, api) {                           // api: goto/back/close, t, store, ...
    container.appendChild(/* your rows, using MAIN_UI controls */);
  },
}]
```

Returning a function from `render` registers a teardown callback. A tool that
registers nothing shows an honest empty note instead of placeholder rows.

### Stylesheet

The host links one file:

```html
<link rel="stylesheet" href="./MAIN_UI/styles/index.css" />
```

`STYLESHEET_HREF` is exported for hosts that need the default path. There is no
CSS-in-JS and no bundler requirement.

## Portability procedure

1. Copy the whole `MAIN_UI/` folder into the other tool's repository.
2. Link `MAIN_UI/styles/index.css`.
3. Create that tool's own config (name, id, glyph, accent, actions, strings).
4. `createMainUI(config).mount(root)`.

Verification: `tests/portability.test.mjs` boots this exact folder with a
different tool (`Chime`, `♪`, `#DB2777`, action ids `bang`/`hush`, storage
`chime:mainui:v2`) and exercises header, drawers, settings, key capture,
duplicate rejection, theme, language and OBS mode. `tests/contract.test.mjs`
enforces that `MAIN_UI` imports no tool folder and contains no tool name,
accent colour or action id.

## Dependency direction

`host / TOOL_CONFIG → MAIN_UI` only. `MAIN_UI` must never import
`TOOL_CONFIG`, `TOOL_UI` or `TOOL_CORE`; the host passes everything through
the config object and the `slots` renderers.

## Persistence

One versioned key: `<namespace>:mainui:v<version>`. Saved objects are merged
onto the defaults, unknown keys are ignored and corrupt payloads fall back to
defaults. A blocked or full `localStorage` degrades to memory without throwing.
Settings are per origin/per site; syncing between an OBS browser source and a
normal browser is not claimed.

## Deliberate Phase 1 limitations

* The centre panel is empty; no tool features, counters or previews exist.
* Broadcast text colour, size, shadow, standby and auto-hide are stored but not
  applied (shown as “not connected” in the UI).
* Broadcast mode, OBS URL copy, remote control, external triggers and
  integrations are disabled/“not connected” with a visible reason.
* `?obs=true` renders a display-only frame with an exit control; no data is
  received and `?remote` / `?trigger` are not implemented.
* Privacy policy content is not written; only the entry point exists.
* Global hotkeys while another application is focused are impossible on the
  web and are not claimed.
