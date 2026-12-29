import { MathUtils, Vector3 } from 'three';

export type Orbit = { yaw: number; elevation: number; distance: number };

export const roomOrbit: Orbit = { yaw: .245, elevation: .193, distance: 12.25 };

export function enterOrbit(side?: 'left' | 'right'): Orbit {
  return side ? { ...roomOrbit, yaw: roomOrbit.yaw + (side === 'left' ? -.25 : .25), distance: roomOrbit.distance - .95 } : { ...roomOrbit };
}

export function positionOrbit(view: Orbit, point: Vector3) {
  const { distance, yaw, elevation } = view;
  point.set(Math.sin(yaw) * Math.cos(elevation) * distance, Math.sin(elevation) * distance, Math.cos(yaw) * Math.cos(elevation) * distance);
}

export function easeOrbit(current: Orbit, target: Orbit, step: number) {
  let moving = false;
  for (const axis of ['yaw', 'elevation', 'distance'] as const) {
    current[axis] = Math.abs(current[axis] - target[axis]) < .0007 ? target[axis] : MathUtils.damp(current[axis], target[axis], 14, step);
    moving ||= current[axis] !== target[axis];
  }
  return moving;
}
