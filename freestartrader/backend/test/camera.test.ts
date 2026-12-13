import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChaseCamera, ChaseFraming, type Vec3 } from '@freestartrader/shared';

const F = ChaseFraming;
const close = (a: Vec3, b: Vec3, tolerance = 1e-6) =>
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]!) < tolerance, `${a} is not ${b}`));
/** Runs the camera for `seconds` in small steps. */
const run = (cam: ChaseCamera, seconds: number, heading: number) => {
  let pose = cam.step(0, heading);
  for (let t = 0; t < seconds; t += 1 / 60) pose = cam.step(1 / 60, heading);
  return pose;
};

test('the camera starts behind and above the ship, looking ahead of it', () => {
  const { eye, target } = new ChaseCamera({ ...F, raise: 0 }).step(1 / 60, 0);
  close(eye, [-F.distance, 0, F.height]);
  close(target, [F.lookAhead, 0, 0]);
});

test('the camera swings round behind a turning ship, not at once', () => {
  const cam = new ChaseCamera();
  cam.step(1 / 60, 0);
  const soon = cam.step(1 / 60, Math.PI / 2);
  assert.ok(soon.eye[1] > -F.distance * 0.2, 'it lags behind the turn');
  close(run(cam, 5, Math.PI / 2).eye, [0, -F.distance, F.height], 1e-3);
});

test('overhead looks down from the south with the ship ahead in the middle', () => {
  const cam = new ChaseCamera();
  cam.overhead = true;
  const { eye, target } = cam.step(1 / 60, 1.2);
  const e = (F.overheadElevation * Math.PI) / 180;
  close(eye, [0, -F.overheadDistance * Math.cos(e), F.overheadDistance * Math.sin(e)]);
  close(target, [0, 0, 0]);
});

/** A camera dragged 90 degrees round to the ship's side, then let go. */
const draggedToSide = () => {
  const cam = new ChaseCamera();
  cam.step(1 / 60, 0);
  cam.startDrag();
  cam.drag(-300, 0);
  close(run(cam, 5, 0).eye, [0, -F.distance, F.height], 1e-2);
  cam.endDrag();
  return cam;
};
const side: Vec3 = [0, -F.distance, F.height];
const behind: Vec3 = [-F.distance, 0, F.height];
/** Runs the camera with the ship moving at `speed` and maybe steered. */
const fly = (cam: ChaseCamera, seconds: number, speed: number, steering = false) => {
  let pose = cam.step(0, 0, speed, steering);
  for (let t = 0; t < seconds; t += 1 / 60) pose = cam.step(1 / 60, 0, speed, steering);
  return pose;
};

test('after a drag the camera stays put while the ship sits still or drifts slowly', () => {
  const cam = draggedToSide();
  close(fly(cam, 30, 0).eye, side, 1e-2);
  close(fly(cam, 30, F.returnSpeed / 2).eye, side, 1e-2);
});

test('steering swings the camera back behind the ship, gently', () => {
  const cam = draggedToSide();
  const soon = fly(cam, 0.2, 0, true);
  assert.ok(soon.eye[1] < -F.distance / 2, 'still mostly at the side after 0.2 s');
  close(fly(cam, F.returnSmoothing * 12, 0).eye, behind, 1e-2);
});

test('flying fast brings the camera back after the return delay', () => {
  const cam = draggedToSide();
  const fast = F.returnSpeed * 2;
  close(fly(cam, F.returnDelay * 0.8, fast).eye, side, 1e-2);
  close(fly(cam, F.returnDelay + F.returnSmoothing * 12, fast).eye, behind, 1e-2);
});

test('the wheel zooms within limits, and zoom stays after letting go', () => {
  const cam = new ChaseCamera();
  cam.wheel(-100);
  assert.equal(cam.zoom, 10);
  cam.wheel(1);
  assert.ok(cam.zoom < 10);
  run(cam, F.returnDelay + 3, 0);
  assert.ok(cam.zoom < 10 && cam.zoom > 8);
});

test('the camera never goes over the top or far under the plane', () => {
  const cam = new ChaseCamera();
  cam.overhead = true;
  cam.startDrag();
  cam.drag(0, 10_000);
  const { eye } = run(cam, 5, 0);
  assert.ok(eye[1] < 0, 'still south of the ship');
  cam.overhead = false;
  cam.drag(0, -10_000);
  assert.ok(run(cam, 5, 0).eye[2] > -0.2 * F.distance);
});

/** Degrees the ship is above the middle of the view, seen from `eye` looking at `target`. */
const shipAboveMiddle = ({ eye, target }: { eye: Vec3; target: Vec3 }) => {
  const pitch = (v: Vec3) => Math.atan2(v[2], Math.hypot(v[0], v[1]));
  const toShip = eye.map((v) => -v) as Vec3;
  const toTarget = target.map((v, i) => v - eye[i]!) as Vec3;
  return (pitch(toShip) - pitch(toTarget)) * 180 / Math.PI;
};

test('behind the ship, the view tilts down so the ship sits above the HUD', () => {
  const plain = shipAboveMiddle(new ChaseCamera({ ...F, raise: 0 }).step(1 / 60, 0));
  const raised = shipAboveMiddle(new ChaseCamera().step(1 / 60, 0));
  assert.ok(Math.abs(raised - plain - F.raise) < 1e-6, `${plain} -> ${raised}`);
  const cam = new ChaseCamera();
  cam.overhead = true;
  close(cam.step(1 / 60, 0).target, [0, 0, 0]);
});

test('dragged off the tail, the camera turns round the ship itself', () => {
  const cam = new ChaseCamera({ ...F, raise: 0 });
  cam.step(1 / 60, 0);
  cam.startDrag();
  cam.drag(-300, 0);
  close(run(cam, 5, 0).target, [0, 0, 0], 1e-2);
});

test('the overhead view has its own zoom limits, in metres from the ship', () => {
  const cam = new ChaseCamera();
  cam.overhead = true;
  const distance = () => Math.hypot(...run(cam, 5, 0).eye);
  cam.wheel(100);
  assert.ok(Math.abs(distance() - F.overheadMinDistance) < 1e-3);
  cam.wheel(-100);
  assert.ok(Math.abs(distance() - F.overheadMaxDistance) < 1e-3);
  // The first step back from the limit moves the camera at once.
  cam.wheel(1);
  assert.ok(distance() < F.overheadMaxDistance - 1);
});
