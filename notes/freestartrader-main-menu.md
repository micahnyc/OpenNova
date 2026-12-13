# Free Star Trader main menu

Status: in progress. The menu, prologue, race picker, Load Game and Options screens are
built and run in the browser preview; not yet tried in OpenSpace, including Quit Game.
Tasks are tracked in `notes/roadmap.md` under "Menus and screens".

## Goal

Make the main menu the first screen for a player who has not started a game. The race picker is a new-game setup step, not the application start screen. Preserve the existing race-selection UI and new-game backend flow.

## Player flow

```text
Main menu
├── New Game → Race selection → start game
├── Load Game → Save selection → resume saved game
├── Options → Options screen → Main menu
└── Quit Game → exit, when supported by the host
```

When a game is already active, opening the in-game Game panel must continue to offer save/load, New Game, Credits, and Back to Game behavior. Do not force an active player through the title screen on a normal page reload.

## Main menu screen

- Show the Free Star Trader title and a space-themed backdrop consistent with the existing retro 1990s PC-game identity and current gunmetal/gold UI styling.
- Primary entries, in this order: **New Game**, **Load Game**, **Options**.
- Show **Quit Game** as a visually secondary action.
- Keep Credits accessible (for example, as a small secondary link/action) without crowding the primary menu.
- Show version/build information if it is available from the existing build; do not invent a version string.
- Work in both the OpenSpace CEF overlay and the browser preview.

## New Game / race selection

- New Game opens the existing race picker.
- Preserve the current race descriptions, playstyle, bonuses, weaknesses, and `newGame` intent.
- Provide a clear Back action to return to the main menu.
- If the race picker was opened from an active game, preserve the existing Back to Game behavior.
- Do not change race data or game-start rules as part of this UI task.

## Load Game

- Move the existing save-slot selection out of the race picker and into a dedicated Load Game view.
- Reuse the existing `saveSlots` data and `load` intent.
- Show a useful empty state when there are no saves.
- Provide Back navigation.
- Do not invent save metadata; only display fields the backend already supplies.

## Options

- Add a dedicated Options view with a Back action.
- For this first pass, show only settings that already exist and are wired up. If there are no user-facing settings yet, use a clear “Options are not available yet” placeholder rather than decorative controls that do nothing.
- Keep the screen structured so audio, display, controls, and gameplay settings can be added later.

## Quit Game

- Use a supported host/application exit mechanism if one exists in the current OpenSpace/CEF integration.
- Browser preview environments may block programmatic tab closing. Do not pretend the game has quit: provide an appropriate unavailable/unsupported response there, or hide/disable the action in that environment.

## Interaction and accessibility

- All menu actions must work by mouse.
- Preserve visible keyboard focus. Add keyboard navigation and activation where practical and consistent with existing input handling.
- Escape/Back should return to the previous menu view without accidentally triggering flight controls.
- Keep the menu usable at the browser preview's supported viewport sizes and in the CEF overlay.

## Implementation notes from current code

- Main UI entry point: `freestartrader/ui/src/main.ts`.
- Styles: `freestartrader/ui/src/style.css`.
- The current `renderStart()` renders the race picker immediately when no game is active. It also embeds save-slot buttons there.
- `picking` currently represents the in-game “New game” flow; separate the top-level menu view from the race-picker state rather than overloading this flag.
- `saveSlots` is populated by the existing `saves` server message; `connect()` requests it with `listSaves`.
- The in-game `gamePanel()` already has save, load, New Game, and Credits actions. Preserve its behavior unless a small shared navigation helper is clearly safer.
- The start screen and race cards already have styles in `style.css`; extend those styles instead of introducing a second visual system.

## Acceptance criteria

- A fresh player sees the main menu, not race selection.
- New Game opens the existing race picker and selecting a race starts a new game as before.
- Back from race selection returns to the main menu (or to the active game if the picker was opened from an active game).
- Load Game lists existing save slots and loads the selected slot.
- Load Game has a useful empty state and a working Back action.
- Options opens a separate view, accurately showing available settings or an explicit not-yet-available placeholder.
- Quit Game never claims success when the host cannot close the application.
- Credits remain reachable.
- Existing in-game save, load, New Game, and Back to Game flows continue to work.
- The browser preview and OpenSpace overlay both render and navigate the menu correctly.
- TypeScript/build checks and relevant tests pass.

## Out of scope

- Implementing the actual audio/display/control/gameplay settings.
- Changing race definitions, starting credits, starting location, or game rules.
- Save format changes or adding metadata the backend does not currently provide.
- A broad UI redesign or new art production beyond using existing assets and styling.


## New Game prologue

New Game opens the opening narrative before race selection. Continue opens the existing race picker; Back returns to the main menu. The narrative copy lives in `freestartrader/ui/src/prologue.ts` so it can be revised independently of the UI.
