import { useEffect, useRef, useState } from "react";
import { Euler, Quaternion, Vector3, MathUtils } from "three";
import { usePlanetCameraStore } from "./planetCameraStore";

// The back of the phone points along the camera's local -Z axis.
export default function MobileSky({ active }) {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [compassOffset, setCompassOffset] = useState(0);
  const compassOffsetRef = useRef(0);
  const locationRequest = useRef(0);

  useEffect(() => {
    if (!active) {
      locationRequest.current += 1;
      setEnabled(false);
    }
  }, [active]);

  useEffect(() => {
    if (!enabled || !active) return undefined;
    const euler = new Euler(0, 0, 0, "YXZ");
    const q = new Quaternion();
    const alternative = new Quaternion();
    const previousOrientation = new Quaternion();
    const screenCorrection = new Quaternion();
    const cameraCorrection = new Quaternion(
      -Math.sqrt(0.5),
      0,
      0,
      Math.sqrt(0.5)
    );
    // Sensor coordinates use east +X and north -Z; Planet Camera uses
    // east -X and north +Z. Rotate the entire camera frame, including roll.
    const mountCorrection = new Quaternion(0, 1, 0, 0);
    const axisZ = new Vector3(0, 0, 1);
    const axisY = new Vector3(0, 1, 0);
    const compassCorrection = new Quaternion();
    const view = new Vector3();
    let previousSampleTime = 0;
    let orientationBranch = false;
    let hasPreviousOrientation = false;
    let timer = window.setTimeout(
      () =>
        setStatus("No orientation data received. Check sensor permissions."),
      4000
    );

    const update = (event) => {
      if (event.alpha == null || event.beta == null || event.gamma == null)
        return;
      const heading = event.webkitCompassHeading;
      if (!event.absolute && !Number.isFinite(heading)) {
        setStatus(
          "Absolute compass orientation unavailable. Try another browser or device."
        );
        return;
      }
      window.clearTimeout(timer);
      const alpha = Number.isFinite(heading) ? 360 - heading : event.alpha;
      const screenAngle =
        window.screen?.orientation?.angle ?? window.orientation ?? 0;
      const orientationFor = (result, alternate) => {
        const beta = event.beta + (alternate ? 180 : 0);
        const gamma = alternate ? -event.gamma : event.gamma;
        euler.set(
          MathUtils.degToRad(beta),
          MathUtils.degToRad(alpha),
          -MathUtils.degToRad(gamma),
          "YXZ"
        );
        return result
          .setFromEuler(euler)
          .multiply(cameraCorrection)
          .multiply(
            screenCorrection.setFromAxisAngle(
              axisZ,
              -MathUtils.degToRad(screenAngle)
            )
          );
      };
      orientationFor(q, orientationBranch);
      orientationFor(alternative, !orientationBranch);
      const now = performance.now();
      const elapsed = previousSampleTime ? now - previousSampleTime : Infinity;
      if (
        hasPreviousOrientation &&
        elapsed < 500 &&
        previousOrientation.angleTo(q) > MathUtils.degToRad(100) &&
        previousOrientation.angleTo(alternative) < MathUtils.degToRad(25)
      ) {
        orientationBranch = !orientationBranch;
        q.copy(alternative);
      }
      previousOrientation.copy(q);
      hasPreviousOrientation = true;
      previousSampleTime = now;
      // Apply a horizontal calibration after continuity tracking, so changing
      // the slider cannot be mistaken for a discontinuity in sensor readings.
      q.premultiply(
        compassCorrection.setFromAxisAngle(
          axisY,
          -MathUtils.degToRad(compassOffsetRef.current)
        )
      );
      view.set(0, 0, -1).applyQuaternion(q);
      const altitude = MathUtils.radToDeg(
        Math.asin(MathUtils.clamp(view.y, -1, 1))
      );
      const azimuth =
        (MathUtils.radToDeg(Math.atan2(view.x, -view.z)) + 360) % 360;
      // Keep the full orientation, rather than reconstructing it from altitude
      // and azimuth: the latter loses roll and flips at the zenith.
      q.premultiply(mountCorrection);
      usePlanetCameraStore.setState({
        planCamAngle: altitude,
        planCamDirection: azimuth,
        mobileOrientation: q.toArray(),
      });
      setStatus("Sensors active. Aim the back of your phone at the sky.");
    };
    // Android exposes absolute readings separately; iOS uses deviceorientation with compass heading.
    const eventName =
      "ondeviceorientationabsolute" in window
        ? "deviceorientationabsolute"
        : "deviceorientation";
    window.addEventListener(eventName, update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(eventName, update);
      usePlanetCameraStore.setState({ mobileOrientation: null });
    };
  }, [active, enabled]);

  const start = async () => {
    if (!window.isSecureContext) {
      setStatus(
        "A secure connection (HTTPS) is required for phone sensors and location."
      );
      return;
    }
    if (!window.DeviceOrientationEvent) {
      setStatus("This browser does not provide phone orientation sensors.");
      return;
    }
    // Request synchronously in the click gesture, as required by iOS.
    let permission;
    try {
      permission =
        typeof window.DeviceOrientationEvent.requestPermission === "function"
          ? window.DeviceOrientationEvent.requestPermission()
          : Promise.resolve("granted");
      const result = await permission;
      if (result !== "granted") {
        setStatus("Orientation permission denied.");
        return;
      }
    } catch (error) {
      setStatus("Could not access orientation sensors: " + error.message);
      return;
    }
    const store = usePlanetCameraStore.getState();
    store.setPlanetCameraTarget("Earth");
    store.setFollowPlanetRotation(true);
    setEnabled(true);
    setStatus("Waiting for orientation and location…");
    setLocationStatus("");
    const requestId = ++locationRequest.current;
    if (!navigator.geolocation) {
      setLocationStatus(
        "Location unavailable. Set latitude and longitude manually."
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (requestId !== locationRequest.current) return;
        usePlanetCameraStore.setState({
          planCamLat: position.coords.latitude,
          planCamLong: position.coords.longitude,
        });
        setLocationStatus("Location acquired.");
      },
      () => {
        if (requestId === locationRequest.current)
          setLocationStatus(
            "Location unavailable. Set latitude and longitude manually."
          );
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  if (!active) return null;
  return (
    <div
      style={{
        position: "fixed",
        right: "8px",
        bottom: "max(8px, env(safe-area-inset-bottom))",
        zIndex: 2147483647,
        maxWidth: "min(260px, 75vw)",
        padding: "8px",
        borderRadius: "6px",
        background: "#202632",
        color: "white",
        fontSize: 12,
      }}
    >
      <button
        type="button"
        onClick={() => {
          if (enabled) {
            locationRequest.current += 1;
            setEnabled(false);
            setStatus("Phone sky disabled.");
          } else start();
        }}
      >
        {enabled ? "Stop phone sky" : "Use phone sky"}
      </button>
      {enabled && (
        <label style={{ display: "block", marginTop: 6 }}>
          Compass adjustment: {compassOffset}°
          <input
            aria-label="Compass adjustment"
            type="range"
            min="-180"
            max="180"
            step="1"
            value={compassOffset}
            onChange={(event) => {
              const value = Number(event.target.value);
              compassOffsetRef.current = value;
              setCompassOffset(value);
            }}
            style={{ display: "block", width: "100%" }}
          />
        </label>
      )}
      {status && <div role="status">{status}</div>}
      {enabled && locationStatus && <div role="status">{locationStatus}</div>}
    </div>
  );
}
