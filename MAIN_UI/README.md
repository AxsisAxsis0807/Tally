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
  slots: { isolated: true, tool: (shadowRoot) => {}, footer: (el) => {} },
});

ui.mount(document.getElementById('app'));
```

* `tool.accentColor` becomes `--mui-accent`; `logoText` is the glyph (default `#`).
* `actions` are definitions only. Without a `handler` a bound key reports
  “not connected”; `MAIN_UI` never implements counting. IDs must be unique,
  nonempty strings of letters, digits, `_` or `-` (up to 80 characters).
  Invalid or repeated IDs cause a configuration error at startup. The exposed
  action list, its definitions, and their default key arrays are read-only.
* `defaultKeys` use the canonical ids produced by `core/keys.js`
  (`ArrowUp`, `Ctrl+Shift+KeyK`, `Numpad1`, …).
* `strings` are merged over the shared dictionaries for that language.
* `toolSettings` defines tool-owned persisted data:
  `{ defaults, arrayItems?, validate(path, value) }`.
  Registered sections receive `api.toolStore` with `get`, `set`, `update`, and
  `subscribe`. It uses `<namespace>:tool:v<version>`, separate from shared
  settings at `<namespace>:mainui:v<version>`. Define every supported field in
  `defaults`; unknown fields are dropped on load. Return `false` from `validate`
  for invalid ranges or enum values. A rejected field reverts to its default.
  Arrays are checked recursively using corresponding default items where
  present; extra items use the first default item. For an empty default array,
  provide a template in `arrayItems`, keyed
  by its path (for example `{ history: { label: '', value: 0 } }`). Nested array
  paths can use `*` for numeric indices (`groups.*.items`). Invalid array
  fields reset individually; arrays can be replaced with `set` and existing
  entries can be changed with `update('history.0.value', next)`.
  Cross-field validators run again after child values are normalized. If the
  result violates a rule, the smallest child reset that restores it is used;
  otherwise the object falls back to its declared default. Defaults themselves
  must satisfy the validator at their declared paths, including array elements
  and `arrayItems` templates. A reused array template is checked again if a
  fallback is needed at a different index. An invalid fallback raises a
  configuration error with its path. Returned state is deeply read-only: use
  `set` or `update` to change it.
* The `tool` and `footer` slot callbacks run once per mount and may return a
  cleanup function called on `destroy`. Theme and language changes keep the
  existing slot DOM, input state, listeners and playback state intact. The
  normal-screen `footer` callback is not run in `?obs=true` displays; the
  `tool` callback still runs there.
* For tool content with its own CSS, set `slots.isolated: true`. The `tool`
  callback then receives an open `ShadowRoot` instead of a light DOM element;
  place the tool stylesheet inside that root. This keeps tool selectors from
  changing the header or drawers and keeps shared styles out of tool controls.
  The light DOM callback remains supported for hosts that already scope their
  own styles. The Phase 1 Tally slot renders nothing.
* Browser and OS reserved shortcuts are rejected when registering or restoring
  bindings. A web page cannot handle global shortcuts while another app has
  focus; the UI states this limitation.

### Registering tool display settings (right drawer)

```js
generalSettings: [{
  id: 'history',
  titleKey: 'tool.section.history',                  // or title: 'History'
  render(container, api) {                           // api: goto/back/close, t, store, ...
    container.appendChild(/* your rows, using MAIN_UI controls */);
  },
}]
```

`titleKey` is looked up in the shared + tool dictionaries on every render, so
the list row and the page title both follow a language switch. A literal
`title` (string or function) keeps working and is used as the fallback when the
key is not translated for the current language.

Returning a function from `render` registers a teardown callback. A tool that
registers nothing shows an honest empty note instead of placeholder rows.
Controls may set `data-mui-focus-id` to a stable operation ID. The drawer
preserves that ID and scroll position across language/theme refreshes and
returns focus to the originating menu item when navigating back. For controls
without an explicit ID, the drawer assigns a language-independent position ID.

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

## Broadcast background vs. the normal screen

The centre panel is a frame with a background layer (`mui-panel__bg`) and a
content layer (`mui-tool-slot`). “Panel opacity” fades **only the background
layer**, so tool content stays at 100% even at 0%.

`broadcast.screenBackground` belongs to the broadcast display. In a normal
browser the stage keeps the theme background unless the user turns on
“Apply to the normal screen too” (`broadcast.applyToNormalView`, default off);
the settings page shows a preview of the chosen background either way. On a
`?obs=true` display the chosen background is always used.

With `transparent` on an OBS display, `html`, `body`, the root and the stage are
given no background at all (`html.mui-obs-transparent`). The transparency
checkerboard is only ever drawn in a normal browser.

## Persistence

Shared settings use `<namespace>:mainui:v<version>`; registered tool settings
use `<namespace>:tool:v<version>`. Saved objects are checked against defaults
field by field, including nested arrays. Unknown or unsafe keys are ignored;
corrupt payloads fall back to defaults. Read access and write access to
`localStorage` are tracked separately. A failed write keeps the latest value
in memory without hiding readable saved data in other keys; a later successful
write saves that key and permits reloads again. If a read fails, changes remain
in memory and no write is attempted until an existing value or confirmed missing
key can be read. `reload()` or the next `set`/`update` retries the read. On
recovery, saved data is loaded first, then the user's pending `set` and `update`
operations are replayed in order: explicitly changed fields win, untouched
fields keep their saved values. This includes explicit default values and null
clears. A failed recovery write keeps the merged state in memory. `readStatus`
reports `ok`, `missing`, `corrupt`, or `unavailable`; `hasPendingChanges` reports
unsaved changes. A blocked or full store never throws, and every deferred or
failed write shows `status.saveFailed` in the current language so a
save is never mistaken for a success. Settings are per origin/per site;
syncing between an OBS browser source and a normal browser is not claimed.

## Deliberate Phase 1 limitations

* The centre panel is empty; no tool features, counters or previews exist.
* Broadcast text colour, size, shadow, standby and auto-hide are stored but not
  applied (shown as “not connected” in the UI).
* Broadcast mode, OBS URL copy, remote control, external triggers and
  integrations are disabled/“not connected” with a visible reason.
* `?obs=true` renders a display-only frame: no header, no notice toasts and no
  permanently drawn control (so nothing leaks into the capture). Esc leaves the
  display, and a pointer movement or focus reveals the exit button for a normal
  browser. No data is received and `?remote` / `?trigger` are not implemented.
* Privacy policy content is not written; only the entry point exists.
* Global hotkeys while another application is focused are impossible on the
  web and are not claimed.
