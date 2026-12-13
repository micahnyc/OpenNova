# Our changes to OpenSpace

Most of what the games need goes in our `GameEngine` module or in data. When something can
only be done inside OpenSpace itself, we change the engine, but each change is **one
self-contained commit** that could be offered to OpenSpace as its own pull request. This
page lists them, so we know what to send upstream later and what to carry forward when the
engine moves.

## How they are kept

- The commits sit on the `opennova` branch in `engine/OpenSpace`, on top of the upstream
  commit the mac port pins (see `README.md`).
- Each one follows OpenSpace's `AGENTS.md` and `.github/AI_CODE_OF_CONDUCT.md`: their code
  style, no AI co-author lines, and today's behaviour as the default, so the change is
  safe for everyone else.
- Settings we add are optional keys in `openspace.cfg`. We set them in
  `common/config/games.cfg`. An OpenSpace without our commits ignores the keys and
  behaves as before, so nightlies still run the games.
- When the engine moves to a newer upstream commit, rebase the branch onto it. Drop any
  commit OpenSpace has merged in the meantime.
- To send one upstream: branch from OpenSpace's `master`, cherry-pick the commit, test,
  and open the pull request from a fork.

## The list

| Commit | What it adds | Why we need it | Upstream |
|---|---|---|---|
| Add a setting for the loading screen logo | `LoadingScreen.Logo` in `openspace.cfg`, default `${DATA}/openspace-logo.png` | Show the game's logo while it loads | Not proposed yet |
| Add a setting for the window icon | `WindowIcon` in `openspace.cfg`, default `${DATA}/openspace-icon.png`. Also loads the icon as RGBA, which GLFW expects: before, an image without an alpha channel came out scrambled | Show the game's icon on the window and taskbar | Not proposed yet |

## Ideas, not written yet

| Change | Why we'd want it |
|---|---|
| A navigator slot that modules can register in `NavigationHandler` | Let a game camera drive the view cleanly, like camera paths do. Until then the module overrides the camera pose each frame. See "Camera controls and ship steering" in `architecture-proposal.md` |
| A build option for the icon built into `OpenSpace.exe` (`apps/OpenSpace/openspace.ico`) | File Explorer and pinned shortcuts show it. Only worth doing once we ship our own installer |
