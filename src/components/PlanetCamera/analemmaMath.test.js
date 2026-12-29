import { Vector3 } from "three";
import { calendarToJD } from "../../utils/time-date-functions";
import { analemmaStartJD, solarDirectionInLocalFrame } from "./analemmaMath";

test("fixed UTC offset maps local noon to the right UTC instant", () => {
  expect(analemmaStartJD(2026, 12, -3)).toBeCloseTo(
    calendarToJD(2026, 1, 1, 15)
  );
  expect(analemmaStartJD(2026, 1, 3)).toBeCloseTo(
    calendarToJD(2025, 12, 31, 22)
  );
});

test("equatorial observer sees Earth-frame +X at zenith and +Y to the north", () => {
  const zenith = solarDirectionInLocalFrame(
    new Vector3(100, 0, 0),
    0,
    0,
    0,
    0.004
  );
  expect(zenith.y).toBeCloseTo(1);
  const north = solarDirectionInLocalFrame(new Vector3(0, 100, 0), 0, 0, 0, 0);
  expect(north.z).toBeCloseTo(1);
  expect(north.y).toBeCloseTo(0);
});
