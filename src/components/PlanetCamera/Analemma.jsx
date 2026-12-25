import { useEffect, useMemo, useState } from "react";
import { Float32BufferAttribute, Vector3 } from "three";
import { usePlotStore, useSettingsStore, useStore } from "../../store";
import { useEphemeridesStore } from "../Ephemerides/ephemeridesStore";
import { usePlotterStore } from "../Plot/plotStore";
import { useCheckerStore } from "../EphemerisChecker/checkerStore";
import { usePlanetCameraStore } from "./planetCameraStore";
import {
  calendarToJD,
  julianDayTimeToPos,
} from "../../utils/time-date-functions";
import { kmToUnits } from "../../utils/celestial-functions";
import { movePlotModel } from "../../utils/plotModelFunctions";
import { analemmaStartJD, solarDirectionInLocalFrame } from "./analemmaMath";

// Sample the hidden plot model, then express each Sun direction in the same
// Earth-fixed local axes as PlanetCamera's mount. The visible clock never moves.
export default function Analemma() {
  const request = usePlanetCameraStore((s) => s.analemmaRequest);
  const visible = usePlanetCameraStore((s) => s.analemmaVisible);
  const target = usePlanetCameraStore((s) => s.planetCameraTarget);
  const latitude = usePlanetCameraStore((s) => s.planCamLat);
  const longitude = usePlanetCameraStore((s) => s.planCamLong);
  const height = usePlanetCameraStore((s) => s.planCamHeight);
  const followPlanetRotation = usePlanetCameraStore((s) => s.followPlanetRotation);
  const [samples, setSamples] = useState(null);
  const [sampleLocation, setSampleLocation] = useState(null);

  useEffect(() => {
    if (!request) return;
    setSamples(null);
    const camera = usePlanetCameraStore.getState();
    if (camera.planetCameraTarget !== "Earth") {
      window.alert("Select Earth in Planet camera to generate an analemma.");
      return;
    }
    if (
      useEphemeridesStore.getState().isGenerating ||
      usePlotterStore.getState().isGenerating ||
      useCheckerStore.getState().isChecking
    ) {
      window.alert("Please wait until the current calculation finishes.");
      return;
    }
    const objects = usePlotStore.getState().plotObjects;
    const earth = objects.find((item) => item.name === "Earth");
    const sun = objects.find((item) => item.name === "Sun");
    const earthSettings = useSettingsStore.getState().getSetting("Earth");
    if (
      !earth?.cSphereRef?.current ||
      !sun?.pivotRef?.current ||
      !earthSettings
    ) {
      window.alert("The model is still loading. Please try again.");
      return;
    }

    const firstDay = calendarToJD(request.year, 1, 1);
    const nextYear = calendarToJD(request.year + 1, 1, 1);
    const positions = [];
    const mean = new Vector3();
    const sunPosition = new Vector3();
    const earthFrame = earth.cSphereRef.current;
    const savedPos = useStore.getState().posRef.current || 0;

    try {
      for (let day = 0; day < nextYear - firstDay; day += request.stepDays) {
        const jd =
          analemmaStartJD(request.year, request.hour, request.utcOffset) + day;
        const pos = julianDayTimeToPos(jd);
        movePlotModel(objects, pos);
        sun.pivotRef.current.getWorldPosition(sunPosition);
        earthFrame.worldToLocal(sunPosition);
        const rotation =
          Number(earthSettings.rotationStart || 0) +
          Number(earthSettings.rotationSpeed || 0) * pos;
        sunPosition.copy(
          solarDirectionInLocalFrame(
            sunPosition,
            rotation,
            camera.planCamLat,
            camera.planCamLong,
            kmToUnits(camera.planCamHeight)
          )
        );
        // Only draw directions above the observer's horizon.
        if (sunPosition.y > 0) {
          mean.add(sunPosition);
          positions.push(sunPosition.x, sunPosition.y, sunPosition.z);
        }
      }
    } finally {
      movePlotModel(objects, savedPos);
    }

    setSamples(positions);
    setSampleLocation({
      latitude: camera.planCamLat,
      longitude: camera.planCamLong,
      height: camera.planCamHeight,
    });
    if (!positions.length) {
      window.alert(
        "The Sun is below the horizon at this time throughout the selected year."
      );
      return;
    }
    // Center the view on the sampled arc unless the phone is controlling it.
    if (!camera.mobileOrientation && mean.lengthSq() > 0) {
      mean.normalize();
      camera.setPlanCamAngle((Math.asin(mean.y) * 180) / Math.PI);
      camera.setPlanCamDirection(
        ((Math.atan2(-mean.x, mean.z) * 180) / Math.PI + 360) % 360
      );
    }
  }, [request]);

  const attribute = useMemo(
    () => (samples ? new Float32BufferAttribute(samples, 3) : null),
    [samples]
  );
  if (
    !visible ||
    target !== "Earth" ||
    !followPlanetRotation ||
    !attribute ||
    !sampleLocation ||
    latitude !== sampleLocation.latitude ||
    longitude !== sampleLocation.longitude ||
    height !== sampleLocation.height
  )
    return null;
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <primitive attach="attributes-position" object={attribute} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffca38"
        size={0.012}
        sizeAttenuation
        depthTest={false}
      />
    </points>
  );
}
