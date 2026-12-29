import { Vector3 } from "three";
import { calendarToJD } from "../../utils/time-date-functions";
import { latToRad, longToRad } from "../../utils/celestial-functions";

export function analemmaStartJD(year, localHour, utcOffset) {
  return calendarToJD(year, 1, 1) + (localHour - utcOffset) / 24;
}

// Earth-equatorial coordinates -> rotating surface -> local camera axes.
export function solarDirectionInLocalFrame(
  sunInEarthFrame,
  rotation,
  latitude,
  longitude,
  observerRadius
) {
  return sunInEarthFrame
    .clone()
    .applyAxisAngle(new Vector3(0, 1, 0), -rotation)
    .applyAxisAngle(new Vector3(0, 1, 0), -longToRad(longitude))
    .applyAxisAngle(new Vector3(1, 0, 0), -latToRad(latitude))
    .sub(new Vector3(0, observerRadius, 0))
    .normalize();
}
