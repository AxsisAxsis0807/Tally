# TOOL_UI

Tool-specific UI for Tally.

**Phase 1: intentionally empty.** `renderToolSlot()` renders nothing, so the
white panel in the centre of the shared frame stays blank. No counters,
± buttons, gauges, history, roulette, timers, dummy buttons or placeholder
copy belong here in this phase.

The host passes the renderer to `MAIN_UI` as `slots.tool`; `MAIN_UI` never
imports this folder.
