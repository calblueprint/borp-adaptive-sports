// Pure helpers for the measurements taken during a trail session: trail
// width (aimed with the camera or typed in) and display units.

export type Vector3 = { x: number; y: number; z: number };

export type WidthMethod = 'camera' | 'manual';

export type WidthMeasurement = { meters: number; method: WidthMethod };

export type SlopeMeasurement = {
  runningSlopePercent: number;
  crossSlopePercent: number;
};

const DEGREES = 180 / Math.PI;
export const METERS_PER_FOOT = 0.3048;
export const METERS_PER_INCH = 0.0254;
export const METERS_PER_MILE = 1609.344;

// Same limits as the database check constraints
export const MAX_WIDTH_METERS = 30;
export const MAX_SLOPE_PERCENT = 100;

/**
 * Gravity in the phone's own axes, pointing down. Expo reports
 * accelerationIncludingGravity pointing down on both platforms; taking away
 * the user's own acceleration leaves the sensor-fused gravity, which hand
 * shake disturbs far less than the raw accelerometer.
 */
export function gravityFromMotion(
  acceleration: Vector3 | null | undefined,
  accelerationIncludingGravity: Vector3 | null | undefined,
): Vector3 | null {
  if (!accelerationIncludingGravity) return null;
  if (!acceleration) return accelerationIncludingGravity;
  return {
    x: accelerationIncludingGravity.x - acceleration.x,
    y: accelerationIncludingGravity.y - acceleration.y,
    z: accelerationIncludingGravity.z - acceleration.z,
  };
}

/**
 * Angle of the back camera's axis above (+) or below (−) the horizon, in
 * degrees. The axis is the phone's −z direction and "up" is −gravity, so the
 * sine of the angle is gravity's z share.
 */
export function cameraElevationDegrees({ x, y, z }: Vector3): number | null {
  const magnitude = Math.hypot(x, y, z);
  if (magnitude === 0) return null;
  return Math.asin(Math.max(-1, Math.min(1, z / magnitude))) * DEGREES;
}

// Aiming closer than this below the horizon reaches too far to be a trail
// width, and tiny angle errors swing the result by metres.
export const MIN_AIM_DEPRESSION_DEGREES = 8;
// Pointing almost straight down is the near edge, not across the trail.
export const MAX_AIM_DEPRESSION_DEGREES = 85;
// Below this the width is too sensitive to the angle to trust; warn.
export const SHALLOW_AIM_DEPRESSION_DEGREES = 20;

/**
 * Horizontal distance to the spot on the ground the camera is aimed at,
 * from a phone held phoneHeightMeters above the ground. Standing on one edge
 * and aiming at the other, that distance is the trail's width.
 *
 * distance = height / tan(angle below the horizon)
 */
export function groundDistanceFromAim(
  phoneHeightMeters: number,
  elevationDegrees: number,
): number | null {
  if (!(phoneHeightMeters > 0)) return null;
  const depression = -elevationDegrees;
  if (
    depression < MIN_AIM_DEPRESSION_DEGREES ||
    depression > MAX_AIM_DEPRESSION_DEGREES
  )
    return null;
  return phoneHeightMeters / Math.tan(depression / DEGREES);
}

export type AimAssessment = {
  elevationDegrees: number;
  spreadDegrees: number;
  steady: boolean;
};

// Hand-held, the camera axis wobbles by a few tenths of a degree
export const STEADY_AIM_SPREAD_DEGREES = 0.5;

function mean(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Averages a window of gravity samples into one aim angle. */
export function assessAim(samples: Vector3[]): AimAssessment | null {
  const angles = samples
    .map(cameraElevationDegrees)
    .filter((angle): angle is number => angle !== null);
  if (angles.length < 2) return null;
  const average = mean(angles);
  const spread = Math.sqrt(mean(angles.map(a => (a - average) ** 2)));
  return {
    elevationDegrees: average,
    spreadDegrees: spread,
    steady: spread <= STEADY_AIM_SPREAD_DEGREES,
  };
}

export function isValidWidth(meters: number) {
  return Number.isFinite(meters) && meters > 0 && meters <= MAX_WIDTH_METERS;
}

/** Feet and inches typed into two fields, as metres; null if not valid. */
export function metersFromFeetInches(
  feetText: string,
  inchesText: string,
): number | null {
  const parse = (text: string) => {
    const trimmed = text.trim();
    if (trimmed === '') return 0;
    if (!/^\d+(\.\d+)?$/.test(trimmed)) return NaN;
    return Number(trimmed);
  };
  const feet = parse(feetText);
  const inches = parse(inchesText);
  if (!Number.isFinite(feet) || !Number.isFinite(inches)) return null;
  const meters = feet * METERS_PER_FOOT + inches * METERS_PER_INCH;
  return isValidWidth(meters) ? meters : null;
}

/** 1.0668 -> "3 ft 6 in"; under a foot -> "8 in". Rounded to the inch. */
export function formatFeetInches(meters: number): string {
  const totalInches = Math.round(meters / METERS_PER_INCH);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  if (feet === 0) return `${inches} in`;
  return inches === 0 ? `${feet} ft` : `${feet} ft ${inches} in`;
}

/** Width for display: "3 ft 6 in (1.07 m)". */
export function formatWidth(meters: number): string {
  return `${formatFeetInches(meters)} (${meters.toFixed(2)} m)`;
}

/** Trail length for display: "0.32 mi (515 m)", or feet for short walks. */
export function formatLength(meters: number): string {
  const miles = meters / METERS_PER_MILE;
  const imperial =
    miles >= 0.1
      ? `${miles.toFixed(2)} mi`
      : `${Math.round(meters / METERS_PER_FOOT)} ft`;
  return `${imperial} (${Math.round(meters)} m)`;
}

/** Distance along the trail, short form: "0.09 mi in" / "120 ft in". */
export function formatDistanceIn(meters: number): string {
  const miles = meters / METERS_PER_MILE;
  return miles >= 0.1
    ? `${miles.toFixed(2)} mi in`
    : `${Math.round(meters / METERS_PER_FOOT)} ft in`;
}

export function formatSlope(percent: number): string {
  return `${percent.toFixed(1)}%`;
}

/** Elapsed time for the recording bar: "4:05", "1:02:09". */
export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}
