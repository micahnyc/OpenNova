// Types shared by game backends and UIs. Browser-safe: no Node imports.

/** The game clock as a UI sees it. */
export interface ClockStatus {
  /** Simulated seconds per real second. */
  deltaTime: number;
  paused: boolean;
  /** "openspace" when following OpenSpace's clock, "local" when running without it. */
  source: 'openspace' | 'local';
}
