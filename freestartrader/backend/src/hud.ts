// The HUD: panels of the UI drawn over the view by OpenSpace, when the UI is in a window
// of its own (the ship's computer). Each panel is a page of the UI on its own
// (?panel=<name>), shown in a ScreenSpaceBrowser. OpenSpace draws those in every window
// but the GUI one, and on every computer of a cluster, which loads the page from the
// master, where this backend runs. Also keeps the display settings, which aren't part of
// a saved game.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  DefaultWindowLayout, type EngineConnection, firstReturn, type WindowLayout,
} from '@common/backend';
import type { DisplaySettings, HudPanel, WindowLayoutChoice } from '@freestartrader/shared';
import { HudPanels } from '@freestartrader/shared';

const Prefix = 'StarTraderHud_';

/**
 * Half the width and height of the view, metres, at the distance OpenSpace puts its
 * screen-space planes (2 m), for the 80° by 50.5° views in common/config/windows. Other
 * fields of view place the panels a little off; they still show.
 */
const HalfWidth = 2 * Math.tan((80 / 2) * (Math.PI / 180));
const HalfHeight = 2 * Math.tan((50.534015846724 / 2) * (Math.PI / 180));
/** Space between a panel and the edge of the view, metres. */
const Margin = 0.04;
/** The pages render at this many pixels per CSS pixel, to stay sharp when scaled up. */
const PixelScale = 2;

type Anchor = 'bottom' | 'top-left' | 'top-right';

interface PanelPlace {
  /** The page's size in CSS pixels: room for the panel at its largest. */
  page: [number, number];
  anchor: Anchor;
  /** The panel's width as a fraction of the view's. */
  width: number;
}

const Places: Record<HudPanel, PanelPlace> = {
  helm: { page: [660, 240], anchor: 'bottom', width: 0.5 },
  comms: { page: [640, 420], anchor: 'bottom', width: 0.5 },
  ship: { page: [380, 480], anchor: 'top-left', width: 0.2 },
  missions: { page: [380, 480], anchor: 'top-right', width: 0.2 },
};

/** Where a panel's plane goes: its centre, and its half width (OpenSpace's Scale). */
export function placePanel(place: PanelPlace): { position: [number, number, number]; scale: number } {
  const halfW = place.width * HalfWidth;
  const halfH = halfW * (place.page[1] / place.page[0]);
  const top = HalfHeight - halfH - Margin;
  const side = HalfWidth - halfW - Margin;
  const corners: Record<Anchor, [number, number]> = {
    bottom: [0, -top],
    'top-left': [-side, top],
    'top-right': [side, top],
  };
  const [x, y] = corners[place.anchor];
  return { position: [x, y, -2], scale: halfW };
}


/**
 * display.json. common/scripts/run.ps1 and run-mac.sh read `windows`, the layout to start
 * OpenSpace with, unless told another.
 */
interface SavedSettings {
  windows?: string;
  hudPanels?: HudPanel[];
  markersInView?: boolean;
}

/** A display setting kept in an OpenSpace user property: a HUD panel, or the markers. */
type Setting = HudPanel | 'markers';
const Settings: readonly Setting[] = [...HudPanels, 'markers'];
const UserProperties = 'UserProperties.';
const PropertyHelp: Record<Setting, string> = {
  helm: 'the helm panel shows over the view',
  ship: 'the ship panel shows over the view',
  missions: 'the missions panel shows over the view',
  comms: 'messages show over the view',
  markers: 'station markers show in the view',
};

/** UserProperties.StarTrader_HudHelm, ..., UserProperties.StarTrader_MarkersInView */
function propertyUri(setting: Setting): string {
  const name = setting === 'markers'
    ? 'MarkersInView' : `Hud${setting[0]!.toUpperCase()}${setting.slice(1)}`;
  return `${UserProperties}StarTrader_${name}`;
}

/**
 * The display settings live in OpenSpace user properties while it runs, so anything in
 * OpenSpace can change them (a key binding in the view's window, an operator's console,
 * a script), and a cluster's computers all have them. This backend acts on the changes
 * and saves them.
 */
export class Hud {
  private settings: DisplaySettings;
  /** Called when a setting changes, from the UI or from OpenSpace. */
  onChange: ((display: DisplaySettings) => void) | null = null;

  constructor(
    private readonly engine: EngineConnection,
    private readonly layout: WindowLayout,
    /** Where the UI is served: http://<host>:<port>/<game>/ */
    private readonly uiUrl: string,
    /** The display settings file. The start scripts read its `windows`. */
    private readonly file: string,
    /** The window layouts to pick from, and the id of the one running, if it's one. */
    layouts: { choices: WindowLayoutChoice[]; running: string | null },
  ) {
    this.settings = {
      separateComputer: layout.separateGui,
      hudPanels: [],
      markersInView: true,
      layouts: layouts.choices,
      runningLayout: layouts.running,
      chosenLayout: layouts.running ?? DefaultWindowLayout,
    };
  }

  get display(): DisplaySettings {
    return this.settings;
  }

  /** Reads the settings saved last time, if any. */
  async load(): Promise<void> {
    try {
      // Without a byte order mark, which Notepad and PowerShell can add.
      const text = (await readFile(this.file, 'utf8')).replace(/^\uFEFF/, '');
      const saved = JSON.parse(text) as SavedSettings;
      const windows = this.settings.layouts.find((l) => l.id === saved.windows)?.id;
      this.settings = {
        ...this.settings,
        hudPanels: (saved.hudPanels ?? []).filter((p) => HudPanels.includes(p)),
        markersInView: saved.markersInView ?? true,
        chosenLayout: windows ?? this.settings.chosenLayout,
      };
    }
    catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.warn(`Display settings: ${(e as Error).message}`);
      }
    }
  }

  /** Shows a panel on the HUD, or takes it off. */
  setPanel(panel: HudPanel, shown: boolean): void {
    if (HudPanels.includes(panel)) this.request(panel, shown);
  }

  /** Shows the station markers in the view, or hides them. */
  setMarkers(shown: boolean): void {
    this.request('markers', shown);
  }

  /**
   * Picks the window layout to start with next time: OpenSpace can't change its windows
   * while it runs, so the player restarts the game.
   */
  setLayout(id: string): void {
    if (!this.settings.layouts.some((l) => l.id === id) || id === this.settings.chosenLayout) return;
    this.settings = { ...this.settings, chosenLayout: id };
    this.save();
    this.onChange?.(this.settings);
  }

  /**
   * Puts the HUD in OpenSpace afresh, as after connecting: its user properties, set to
   * the saved settings, and the panels on the HUD.
   */
  async sync(): Promise<void> {
    this.remove(HudPanels);
    for (const setting of Settings) {
      const uri = propertyUri(setting);
      const id = uri.slice(UserProperties.length);
      const label = setting === 'markers' ? 'Station markers in view' : `HUD: ${setting}`;
      // OpenSpace keeps user properties until it quits; only the first connection adds them.
      await this.engine.call('openspace.hasProperty', [uri], { returnValue: true })
        .then(async (has) => {
          if (firstReturn(has) !== true) {
            await this.engine.call('openspace.addCustomProperty', [
              id, 'BoolProperty', label, `Free Star Trader: ${PropertyHelp[setting]}`,
            ]);
          }
          await this.engine.call('openspace.setPropertyValueSingle', [uri, this.value(setting)]);
          // Calls without a return don't wait for OpenSpace to run them; this one comes
          // back after those ran, once the property exists.
          await this.engine.call('openspace.hasProperty', [uri], { returnValue: true });
          this.engine.subscribe('subscribe', { event: 'start_subscription', uri }, (payload) => {
            const p = payload as { type?: string; value?: unknown };
            if (p.type === 'value' && typeof p.value === 'boolean') this.apply(setting, p.value);
          });
        })
        .catch((e: Error) => console.warn(`HUD ${setting}: ${e.message}`));
    }
    if (!this.layout.separateGui) return;
    for (const panel of this.settings.hudPanels) this.add(panel);
  }

  /**
   * Sets a user property in OpenSpace, which calls apply() for it; whatever else sets it,
   * such as a key binding or a script, has the same effect. Without OpenSpace, applies
   * it at once.
   */
  private request(setting: Setting, shown: boolean): void {
    if (this.engine.connected) {
      this.engine.call('openspace.setPropertyValueSingle', [propertyUri(setting), shown])
        .catch((e: Error) => console.warn(`HUD ${setting}: ${e.message}`));
    }
    else this.apply(setting, shown);
  }

  private value(setting: Setting): boolean {
    return setting === 'markers'
      ? this.settings.markersInView : this.settings.hudPanels.includes(setting);
  }

  private apply(setting: Setting, shown: boolean): void {
    if (this.value(setting) === shown) return;
    if (setting === 'markers') {
      this.settings = { ...this.settings, markersInView: shown };
    }
    else {
      // In HudPanels order, so the file and the HUD don't depend on the order of clicks.
      const panels = HudPanels.filter((p) => (p === setting ? shown : this.settings.hudPanels.includes(p)));
      this.settings = { ...this.settings, hudPanels: panels };
      if (shown) this.add(setting);
      else this.remove([setting]);
    }
    this.save();
    this.onChange?.(this.settings);
  }

  private add(panel: HudPanel): void {
    if (!this.layout.separateGui || !this.engine.connected) return;
    const place = Places[panel];
    const { position, scale } = placePanel(place);
    const url = `${this.uiUrl}?panel=${panel}&width=${place.page[0]}`;
    this.engine.call('openspace.addScreenSpaceRenderable', [{
      Type: 'ScreenSpaceBrowser',
      Identifier: `${Prefix}${panel}`,
      Name: `HUD: ${panel}`,
      Url: url,
      Dimensions: [place.page[0] * PixelScale, place.page[1] * PixelScale],
      // Flat to the screen: facing the camera would tilt the ones off centre.
      Placement: { CartesianPosition: position, Scale: scale, FaceCamera: false },
    }]).catch((e: Error) => console.warn(`HUD ${panel}: ${e.message}`));
  }

  private remove(panels: readonly HudPanel[]): void {
    if (!this.engine.connected) return;
    const ids = panels.map((p) => `"${Prefix}${p}"`).join(', ');
    this.engine.runScript(`for _, id in ipairs({ ${ids} }) do `
      + 'if openspace.hasProperty("ScreenSpace." .. id .. ".Enabled") then '
      + 'openspace.removeScreenSpaceRenderable(id) end end');
  }

  private save(): void {
    const { hudPanels, markersInView, chosenLayout } = this.settings;
    const saved: SavedSettings = { windows: chosenLayout, hudPanels, markersInView };
    mkdir(path.dirname(this.file), { recursive: true })
      .then(() => writeFile(this.file, `${JSON.stringify(saved, null, 2)}\n`))
      .catch((e: Error) => console.warn(`Display settings: ${e.message}`));
  }
}
