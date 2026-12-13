# Free Star Trader UI artwork

Large UI artwork is not committed to GitHub. Developers sync the shared Dropbox
folder to their computer and point OpenNova at the local synced directory with
`OPENNOVA_ASSET_DIR`, the same environment variable already used for shared 3D models.

## Folder layout

```text
<OPENNOVA_ASSET_DIR>/
└── freestartrader/
    ├── ui-source/      original, full-size artwork (put new art here)
    └── ui/             small copies the game uses, made by `npm run ui-images`
        ├── backgrounds/
        ├── factions/
        ├── portraits/
        ├── ships/
        └── stations/
```

## Ownership

Art in `ui-source/` is owned by Free Star Trader: made for the game by the project,
including images generated with AI tools. `ui-source/licence.txt` says so, and lists
each image with how it was made; add a line there for each new image. Art from anyone
else needs its own `<image name>.licence.txt` beside it, with the licence and where it
came from, before it is used.

## Making the small copies

The game never uses the originals directly. After adding or changing art in
`ui-source/`, run `npm run ui-images` (with `OPENNOVA_ASSET_DIR` set). It writes a
WebP copy of each image to `ui/` at the same relative path, scaled down to at most
1600 pixels wide, and skips copies that are already up to date. SVG files are copied
unchanged. Refer to the copy in code: `ui-source/backgrounds/main-menu.png` becomes
`backgrounds/main-menu.webp`.

A UI image is requested by its path relative to `freestartrader/ui`. In TypeScript, use the shared helper so a failed request also falls back in static browser previews:

```ts
import { uiImage } from './images.js';

const artwork = uiImage('backgrounds/main-menu.webp', 'Main menu artwork');
container.append(artwork);
```

For plain markup, the equivalent production URL is `/freestartrader/images/backgrounds/main-menu.webp`.

The backend serves the matching file from the shared folder first, then checks
`freestartrader/assets/ui` for small game-owned artwork. If neither exists, it
serves `freestartrader/assets/ui/placeholders/missing.svg`. The Vite build also
copies the small `assets/ui` folder into `ui/dist`, allowing the helper to fall
back even in a static browser preview. The browser never needs Dropbox access and
does not receive a Dropbox URL.

## Local setup

1. Install Dropbox Desktop and sync the shared `OpenNova-Assets` folder.
2. Set `OPENNOVA_ASSET_DIR` to the local path of that synced folder before starting
   the OpenNova backend.
3. Put original Free Star Trader UI images under `freestartrader/ui-source` inside
   that folder, then run `npm run ui-images`.
4. Restart the backend after changing the environment variable.

The same root can hold both model folders and UI artwork. Keep large source artwork
in Dropbox; only lightweight placeholders and code belong in GitHub.

## Image guidelines

- Use stable, lowercase, hyphenated filenames.
- Prefer WebP or AVIF for large backgrounds and illustrations; use SVG for simple
  logos and insignias.
- Provide meaningful `alt` text in the UI.
- Do not commit large art files to the repository.
- The placeholder is deliberately generic until a specific replacement is available.
