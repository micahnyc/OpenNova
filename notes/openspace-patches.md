# Our changes to OpenSpace

Most of what the games need goes in our `GameEngine` module or in data. When something can
only be done inside OpenSpace itself, we change the engine, but each change is **one
self-contained commit** that could be offered to OpenSpace as its own pull request. This
page lists them, so we know what to send upstream later and what to carry forward when the
engine moves.

## How they are kept

- Each change is a patch file in `engine/patches`, made with `git format-patch`. Our
  repository still pins `engine/OpenSpace` to plain upstream OpenSpace, the commit the mac
  port pins (see `README.md`), so we can go months without a pull request to OpenSpace
  and nothing needs a fork.
- The build scripts apply them: `common/scripts/build.ps1` as commits on an `opennova`
  branch in `engine/OpenSpace`, on top of the pinned commit; `build-mac.sh` on top of the
  mac port's own patches in its copy of OpenSpace. Both use
  `node common/scripts/engine-patches.mjs apply`, which does nothing when they are already
  there and stops rather than lose engine commits that haven't been exported.
- `.gitmodules` has git ignore `engine/OpenSpace`, so the local `opennova` branch never
  shows up as a change and can't be committed by mistake: its commits exist only on each
  computer. `repin-mac-port.sh` records a new pin explicitly.
- Each change follows OpenSpace's `AGENTS.md` and `.github/AI_CODE_OF_CONDUCT.md`: their
  code style, no AI co-author lines, and today's behaviour as the default, so the change
  is safe for everyone else.
- Settings we add are optional keys in `openspace.cfg`. We set them in
  `common/config/games.cfg`. An OpenSpace without our patches ignores the keys and
  behaves as before, so nightlies still run the games.

## Changing them

1. Build once, so `engine/OpenSpace` is on the `opennova` branch.
2. Make the change as a commit on that branch: a new commit for a new change, or amend
   the existing one (`git rebase -i` in `engine/OpenSpace`) to change one. One commit per
   change, each building on its own.
3. Run `node common/scripts/engine-patches.mjs export`, which rewrites `engine/patches`
   from the branch, and commit the patch files in our repository.

When the engine moves to a newer upstream commit (`repin-mac-port.sh`), the next build
applies the patches to it. If one no longer applies, rebase the `opennova` branch onto the
new pin by hand, fix the conflict, and export again. Drop any patch OpenSpace has merged
in the meantime.

To send one upstream: branch from OpenSpace's `master`, apply that one patch with
`git am`, test, and open the pull request from a fork.

## The list

| Commit | What it adds | Why we need it | Upstream |
|---|---|---|---|
| Add a setting for the loading screen logo | `LoadingScreen.Logo` in `openspace.cfg`, default `${DATA}/openspace-logo.png` | Show the game's logo while it loads | Not proposed yet |
| Add a setting for the window icon | `WindowIcon` in `openspace.cfg`, default `${DATA}/openspace-icon.png`. Also loads the icon as RGBA, which GLFW expects: before, an image without an alpha channel came out scrambled | Show the game's icon on the window and taskbar | Not proposed yet |
| Add per-star fading to `RenderableStars` | `StarFade` accepts comma-separated `catalogue-index:opacity` pairs; unlisted stars retain full opacity | Fade individual catalogue stars during system transitions | Not proposed yet |
| Send the right key codes for punctuation keys to the web browser | Maps the punctuation keys (`;` `=` `,` `-` `.` `/` `[` `\` `]` `'` and the grave accent) to Windows key codes, which Chromium uses on every platform, and gives character events the character itself. Removes the workarounds for Shift+Minus, Period and Apostrophe | The game's `[` and `]` arrived as the Windows and Menu keys. Fixes Windows and Linux; on macOS CEF reads `native_key_code` instead, which this doesn't change (untested there) | Not proposed yet |

`StarFade` example: `StarFade = "12:0.5,42:0.0"` sets catalogue entry 12 to half opacity and hides entry 42. The indices refer to the original order in the loaded SPECK dataset. Update the property over time from Lua or the game module to animate stars independently.

## Ideas, not written yet

| Change | Why we'd want it |
|---|---|
| A navigator slot that modules can register in `NavigationHandler` | Let a game camera drive the view cleanly, like camera paths do. Until then the module overrides the camera pose each frame. See "Camera controls and ship steering" in `architecture-proposal.md` |
| A build option for the icon built into `OpenSpace.exe` (`apps/OpenSpace/openspace.ico`) | File Explorer and pinned shortcuts show it. Only worth doing once we ship our own installer |
