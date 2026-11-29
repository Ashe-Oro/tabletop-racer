import { clamp } from './geometry'

export interface AimContext {
  heading: number
  trackHeading: number
}

const FULL_TILT_ANGLE = 75 * Math.PI / 180
const STEER_PER_RADIAN = 5

export function aimSteering(tilt: number, { heading, trackHeading }: AimContext) {
  const targetHeading = trackHeading + clamp(tilt, -1, 1) * FULL_TILT_ANGLE
  const delta = targetHeading - heading
  let error = Math.atan2(Math.sin(delta), Math.cos(delta))
  // Equivalent headings can round to either side of the antipode.
  if (Math.PI - Math.abs(error) < 1e-10) error = (tilt < 0 ? -1 : 1) * Math.PI

  // Car.step applies yaw directly with no angular inertia. Ease out of full
  // lock into proportional decay as the remaining angle approaches zero.
  const proportional = STEER_PER_RADIAN * error
  const steer = proportional / Math.hypot(1, proportional)
  return { heading, trackHeading, targetHeading, error, steer }
}
