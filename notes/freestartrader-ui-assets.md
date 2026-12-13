# Free Star Trader UI artwork

Large UI artwork is not committed to GitHub. Developers sync the shared Dropbox
folder to their computer and point OpenNova at the local synced directory with
`OPENNOVA_ASSET_DIR`, the same environment variable already used for shared 3D models.

## Folder layout

```text
<OPENNOVA_ASSET_DIR>/
└── freestartrader/
    └── ui/
        ├── backgrounds/
        ├── factions/
        ├── portraits/
        ├── ships/
        └── stations/
```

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
3. Put Free Star Trader UI images under `freestartrader/ui` inside that folder.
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
