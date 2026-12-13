// The chase camera, for the browser preview. Inside OpenSpace the GameEngine module does
// the same sums in C++ (updateChaseCamera and the chaseMouse functions in
// module/gameengine/gameenginemodule.cpp); keep the two in step.
//
// The camera swings round behind the ship as it turns, can be dragged round and tilted
// with the mouse, eases back behind the ship once the player steers or flies fast,
// zooms with the wheel, and can move overhead with north (+y) at the top of the screen.

/** Where the camera sits; the backend sets the same numbers on the GameEngine module. */
export const ChaseFraming = {
  /** Start in the overhead view; V switches to behind the ship and back. */
  startOverhead: true,
  /** Behind the ship, metres. */
  distance: 120,
  /** Above the ship's plane, metres. */
  height: 40,
  /** How far ahead of the ship the camera looks, metres. */
  lookAhead: 60,
  /**
   * Behind the ship, tilt the view down this many degrees so the ship sits higher on
   * the screen, clear of the HUD along the bottom. Not in the overhead view.
   */
  raise: 8,
  /** Overhead view: distance from the ship, metres, and angle above the plane, degrees. */
  overheadDistance: 450,
  overheadElevation: 75,
  /** How close and how far the wheel can zoom the overhead view, metres from the ship. */
  overheadMinDistance: 60,
  overheadMaxDistance: 2000,
  /** How slowly the camera follows, seconds; about a third remains after this long. */
  smoothing: 0.25,
  /**
   * After a drag the camera stays put until the player steers, or until the ship has
   * been faster than 
eturnSpeed (metres a second) for 
eturnDelay seconds after
   * letting go. Then it swings back behind the ship, taking about 
eturnSmoothing
   * seconds. A negative delay never returns; a negative speed returns only on steering.
   */
  returnDelay: 1.0,
  returnSpeed: 1500,
  returnSmoothing: 1.0,
};

/** Mouse feel, as in the GameEngine module. */
export const CameraMouse = {
  orbitPerPixel: 0.3,
  tiltPerPixel: 0.25,
  zoomPerStep: 1.15,
  minTilt: -30,
  maxTilt: 70,
  minZoom: 0.25,
  maxZoom: 10,
};

const Deg = Math.PI / 180;
const MinElevation = -10 * Deg;
const MaxElevation = 88 * Deg;
const MaxEaseStep = 0.5;
/**
 * Swung this far off the ship's tail, the camera looks at the ship itself rather than
 * ahead of it, so dragging turns it round the ship's middle. The change is gradual, and
 * flat near the tail, so small drags there don't shake the view.
 */
const LookAheadFadeAngle = 45 * Deg;

/** An angle's equivalent in [-pi, pi], like C's `remainder`. */
function wrap(a: number): number {
  return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export type Vec3 = [number, number, number];

/** A camera pose relative to the ship, on the zone's plane: x and y on it, z up. */
export interface CameraPose {
  eye: Vec3;
  target: Vec3;
}

/**
 * Where a camera flown in from afar (at the end of a jump) should stop: where the chase
 * camera would sit with the player's view and zoom, but looking at the ship itself, as a
 * flight to a node does. The chase camera then takes over and eases its look-ahead in.
 */
export function arrivalPose(heading: number, overhead: boolean, zoom = 1): CameraPose {
  const camera = new ChaseCamera();
  camera.overhead = overhead;
  camera.zoom = zoom;
  camera.lookAhead = 0;
  camera.raise = 0;
  return camera.step(0, heading);
}

/**
 * A target the same distance from `eye` as `target`, but `angle` radians lower as seen
 * from there: looking at it puts what was in the middle of the view higher up.
 */
function raised(eye: Vec3, target: Vec3, angle: number): Vec3 {
  if (angle === 0) return target;
  const d = target.map((v, i) => v - eye[i]!) as Vec3;
  const length = Math.hypot(...d);
  const ahead = d.map((v) => v / length) as Vec3;
  // Right is ahead x up (0, 0, 1); the view's own up is right x ahead.
  const r = Math.hypot(ahead[0], ahead[1]);
  const right: Vec3 = [ahead[1] / r, -ahead[0] / r, 0];
  const up: Vec3 = [
    right[1] * ahead[2] - right[2] * ahead[1],
    right[2] * ahead[0] - right[0] * ahead[2],
    right[0] * ahead[1] - right[1] * ahead[0],
  ];
  const c = Math.cos(angle);
  const sn = Math.sin(angle);
  return eye.map((v, i) => v + (ahead[i]! * c - up[i]! * sn) * length) as Vec3;
}

export class ChaseCamera {
  /** Where the player has put the camera: degrees, degrees, a multiplier, a view. */
  orbit = 0;
  tilt = 0;
  zoom = 1;
  overhead = false;

  private dragging = false;
  private idle = 0;
  /** Swinging back behind the ship after a drag, more gently. */
  private returning = false;
  /** How far ahead of the ship to look, metres; changes ease in, as in GameEngine. */
  lookAhead: number;
  /** How far to tilt the view down, degrees; changes ease in too. */
  raise: number;
  private eased: {
    heading: number; orbit: number; tilt: number; zoom: number; overhead: number;
    lookAhead: number; raise: number;
  } | null = null;

  constructor(private readonly framing = ChaseFraming) {
    this.lookAhead = framing.lookAhead;
    this.raise = framing.raise;
  }

  /** Puts the camera where it is heading at once; for after the ship jumps or docks. */
  snap(): void {
    this.eased = null;
  }

  startDrag(): void {
    this.dragging = true;
    this.returning = false;
  }

  /** The view follows the hand: drag right and the scene turns right. Pixels. */
  drag(dx: number, dy: number): void {
    if (!this.dragging) return;
    this.orbit = wrap((this.orbit - dx * CameraMouse.orbitPerPixel) * Deg) / Deg;
    this.tilt = Math.min(
      CameraMouse.maxTilt, Math.max(CameraMouse.minTilt, this.tilt + dy * CameraMouse.tiltPerPixel),
    );
    this.idle = 0;
  }

  endDrag(): void {
    this.dragging = false;
    this.idle = 0;
  }

  /** Wheel steps; positive (away from you) moves in. */
  wheel(steps: number): void {
    this.zoom = this.clampZoom(this.clampZoom(this.zoom) * CameraMouse.zoomPerStep ** -steps);
  }

  /** The zoom kept within the current view's limits; the overhead view has its own. */
  private clampZoom(zoom: number): number {
    const f = this.framing;
    let lo = CameraMouse.minZoom;
    let hi = CameraMouse.maxZoom;
    if (this.overhead && f.overheadDistance > 0) {
      lo = f.overheadMinDistance / f.overheadDistance;
      hi = Math.max(lo, f.overheadMaxDistance / f.overheadDistance);
    }
    return Math.min(hi, Math.max(lo, zoom));
  }

  /**
   * Advances `dt` seconds with the ship facing `heading` radians, moving at `speed`
   * metres a second, with the player `steering` it or not; returns the pose.
   */
  step(dt: number, heading: number, speed = 0, steering = false): CameraPose {
    const f = this.framing;
    if (!this.dragging && f.returnDelay >= 0 && (this.orbit !== 0 || this.tilt !== 0)) {
      this.idle += dt;
      const fast = f.returnSpeed >= 0 && speed > f.returnSpeed && this.idle >= f.returnDelay;
      if (steering || fast) {
        this.orbit = 0;
        this.tilt = 0;
        this.returning = true;
      }
    }
    const want = {
      heading,
      orbit: this.orbit * Deg,
      tilt: this.tilt * Deg,
      zoom: this.clampZoom(this.zoom),
      overhead: this.overhead ? 1 : 0,
      lookAhead: this.lookAhead,
      raise: this.raise * Deg,
    };
    let s = this.eased;
    if (!s || dt > MaxEaseStep) {
      s = { ...want };
    }
    else {
      const ease = (smoothing: number) => (smoothing > 0 ? 1 - Math.exp(-dt / smoothing) : 1);
      const k = ease(f.smoothing);
      // Swinging back after a drag is gentler than following the ship.
      const back = this.returning ? ease(f.returnSmoothing) : k;
      s.heading = wrap(s.heading + wrap(want.heading - s.heading) * k);
      s.orbit = wrap(s.orbit + wrap(want.orbit - s.orbit) * back);
      s.tilt += (want.tilt - s.tilt) * back;
      if (Math.abs(want.orbit - s.orbit) < 1e-4 && Math.abs(want.tilt - s.tilt) < 1e-4) {
        this.returning = false;
      }
      s.zoom += (want.zoom - s.zoom) * k;
      s.overhead += (want.overhead - s.overhead) * k;
      s.lookAhead += (want.lookAhead - s.lookAhead) * k;
      s.raise += (want.raise - s.raise) * k;
    }
    this.eased = s;

    // Behind the ship, or south of it looking north so +y is at the top of the screen.
    const chaseYaw = s.heading + Math.PI;
    const yaw = chaseYaw + wrap(-Math.PI / 2 - chaseYaw) * s.overhead + s.orbit;
    const elevation = Math.min(MaxElevation, Math.max(MinElevation,
      mix(Math.atan2(f.height, f.distance), f.overheadElevation * Deg, s.overhead) + s.tilt));
    const range = mix(Math.hypot(f.distance, f.height), f.overheadDistance, s.overhead) * s.zoom;
    const offAngle = Math.min(1, Math.hypot(s.orbit, s.tilt) / LookAheadFadeAngle);
    const offTail = offAngle * offAngle * (3 - 2 * offAngle);
    const ahead = s.lookAhead * (1 - s.overhead) * (1 - offTail);
    const eye: Vec3 = [
      range * Math.cos(elevation) * Math.cos(yaw),
      range * Math.cos(elevation) * Math.sin(yaw),
      range * Math.sin(elevation),
    ];
    const target: Vec3 = [ahead * Math.cos(s.heading), ahead * Math.sin(s.heading), 0];
    return { eye, target: raised(eye, target, s.raise * (1 - s.overhead)) };
  }
}
