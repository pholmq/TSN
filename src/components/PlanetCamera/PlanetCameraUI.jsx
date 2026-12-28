import { useEffect, useRef } from "react";
import { createPortal } from "react-dom"; // <--- Import createPortal
import { useControls, Leva, useCreateStore, button, folder } from "leva";
import { useGesture } from "@use-gesture/react";
import { useStore, useSettingsStore } from "../../store";
import { usePlanetCameraStore } from "./planetCameraStore";
import { unitsToKm } from "../../utils/celestial-functions";
import PlanetCameraMapHUD from "./PlanetCameraMapHUD";
import useMobileSky from "./MobileSky";

const PlanetCameraUI = () => {
  const planetCamera = useStore((s) => s.planetCamera);
  const phoneSky = useMobileSky(planetCamera);
  const phoneSkyRef = useRef(phoneSky);
  phoneSkyRef.current = phoneSky;
  const planetCameraTarget = usePlanetCameraStore((s) => s.planetCameraTarget);
  const setPlanetCameraTarget = usePlanetCameraStore(
    (s) => s.setPlanetCameraTarget
  );
  const getSetting = useSettingsStore((s) => s.getSetting);

  const planCamLat = usePlanetCameraStore((s) => s.planCamLat);
  const setPlanCamLat = usePlanetCameraStore((s) => s.setPlanCamLat);
  const planCamLong = usePlanetCameraStore((s) => s.planCamLong);
  const setPlanCamLong = usePlanetCameraStore((s) => s.setPlanCamLong);
  const planCamHeight = usePlanetCameraStore((s) => s.planCamHeight);
  const setPlanCamHeight = usePlanetCameraStore((s) => s.setPlanCamHeight);
  const planCamAngle = usePlanetCameraStore((s) => s.planCamAngle);
  const setPlanCamAngle = usePlanetCameraStore((s) => s.setPlanCamAngle);
  const planCamDirection = usePlanetCameraStore((s) => s.planCamDirection);
  const setPlanCamDirection = usePlanetCameraStore(
    (s) => s.setPlanCamDirection
  );
  const planCamFov = usePlanetCameraStore((s) => s.planCamFov);
  const setPlanCamFov = usePlanetCameraStore((s) => s.setPlanCamFov);
  const planCamFar = usePlanetCameraStore((s) => s.planCamFar);
  const setPlanCamFar = usePlanetCameraStore((s) => s.setPlanCamFar);
  const showGround = usePlanetCameraStore((s) => s.showGround);
  const setShowGround = usePlanetCameraStore((s) => s.setShowGround);

  const followPlanetRotation = usePlanetCameraStore(
    (s) => s.followPlanetRotation
  );
  const setFollowPlanetRotation = usePlanetCameraStore(
    (s) => s.setFollowPlanetRotation
  );

  // Get planet radius and calculate surface height
  const planetSettings = getSetting(planetCameraTarget);
  const planetRadiusInUnits = planetSettings?.actualSize || 0.00426;
  const planetRadiusKm = unitsToKm(planetRadiusInUnits);
  const surfaceHeight = planCamHeight - planetRadiusKm;

  const plancamUIStore = useCreateStore();
  const isUpdatingFromCity = useRef(false);
  const analemmaValues = useRef({
    year: new Date().getFullYear(),
    hour: 12,
    utcOffset: -new Date().getTimezoneOffset() / 60,
    stepDays: 7,
  });

  // Calculate zoom from FOV
  const planCamZoom = 121 - planCamFov;
  const setPlanCamZoom = (zoomValue) => {
    setPlanCamFov(121 - zoomValue);
  };

  // Define locations for each planet
  const locationsByPlanet = {
    Earth: {
      "-": { lat: null, long: null },

      // --- Europe ---
      "Athens, Greece": { lat: 37.98, long: 23.73 },
      "Berlin, Germany": { lat: 52.52, long: 13.41 },
      "Istanbul, Turkey": { lat: 41.01, long: 28.98 },
      "London, UK": { lat: 51.51, long: -0.13 },
      "Madrid, Spain": { lat: 40.41, long: -3.7 },
      "Moscow, Russia": { lat: 55.76, long: 37.62 },
      "Paris, France": { lat: 48.86, long: 2.35 },
      "Reykjavik, Iceland": { lat: 64.15, long: -21.94 },
      "Rome, Italy": { lat: 41.9, long: 12.5 },
      "Stockholm, Sweden": { lat: 59.33, long: 18.07 },

      // --- North America ---
      "Anchorage, USA": { lat: 61.22, long: -149.9 },
      "Los Angeles, USA": { lat: 34.05, long: -118.24 },
      "Mexico City, Mexico": { lat: 19.43, long: -99.13 },
      "New York, USA": { lat: 40.71, long: -74.01 },
      "Clear Creek Abbey, USA": { lat: 36.03, long: -95.19 },
      "Toronto, Canada": { lat: 43.65, long: -79.38 },
      "Vancouver, Canada": { lat: 49.28, long: -123.12 },

      // --- South America ---
      "Bogota, Colombia": { lat: 4.71, long: -74.07 },
      "Buenos Aires, Arg.": { lat: -34.6, long: -58.38 },
      "Lima, Peru": { lat: -12.04, long: -77.04 },
      "Rio de Jan., Brazil": { lat: -22.91, long: -43.17 },
      "Santiago, Chile": { lat: -33.45, long: -70.67 },
      "Sao Paulo, Brazil": { lat: -23.55, long: -46.63 },

      // --- Asia ---
      "Bangkok, Thailand": { lat: 13.76, long: 100.5 },
      "Beijing, China": { lat: 39.9, long: 116.41 },
      "Dubai, UAE": { lat: 25.2, long: 55.27 },
      "Hong Kong, China": { lat: 22.32, long: 114.17 },
      "Mumbai, India": { lat: 19.08, long: 72.88 },
      "Seoul, South Korea": { lat: 37.57, long: 126.98 },
      "Shanghai, China": { lat: 31.23, long: 121.47 },
      "Singapore, Singap.": { lat: 1.35, long: 103.82 },
      "Tokyo, Japan": { lat: 35.68, long: 139.69 },

      // --- Africa ---
      "Cairo, Egypt": { lat: 30.04, long: 31.24 },
      "Cape Town, S.A.": { lat: -33.92, long: 18.42 },
      "Lagos, Nigeria": { lat: 6.52, long: 3.38 },
      "Nairobi, Kenya": { lat: -1.29, long: 36.82 },

      // --- Australia / Oceania ---
      "Melbourne, Aus.": { lat: -37.81, long: 144.96 },
      "Sydney, Aus.": { lat: -33.87, long: 151.21 },
      "Wellington, N.Z.": { lat: -41.29, long: 174.78 },

      // --- Poles ---
      "North Pole": { lat: 90.0, long: 0.0 },
      "South Pole": { lat: -90.0, long: 0.0 },
    },

    Moon: {
      "-": { lat: null, long: null },

      "Tycho Crater": { lat: -43.31, long: -11.36 },
      "Copernicus Crater": { lat: 9.62, long: -20.08 },
      "Mare Tranquillitatis": { lat: 8.5, long: 31.4 },
      "South Pole": { lat: -89.9, long: 0 },
    },

    Mars: {
      "-": { lat: null, long: null },
      "Olympus Mons": { lat: 18.65, long: -133.8 },
      "Valles Marineris": { lat: -13.9, long: -59.2 },
      "Curiosity Rover": { lat: -4.59, long: 137.44 },
      "Perseverance Rover": { lat: 18.45, long: 77.45 },
      "Jezero Crater": { lat: 18.38, long: 77.58 },
      "Gale Crater": { lat: -5.4, long: 137.8 },
      "Hellas Basin": { lat: -42.4, long: 70.5 },
      "Tharsis Region": { lat: 0, long: -110 },
    },

    Mercury: {
      "-": { lat: null, long: null },
      "Caloris Basin": { lat: 30.5, long: -170 },
      "Beethoven Basin": { lat: -20.3, long: -124 },
    },

    Venus: {
      "-": { lat: null, long: null },
      "Maxwell Montes": { lat: 65.2, long: 3.3 },
      "Aphrodite Terra": { lat: -5, long: 105 },
    },

    Sun: {
      "-": { lat: null, long: null },
      Equator: { lat: 0, long: 0 },
      "North Pole": { lat: 89, long: 0 },
    },
  };

  // Get locations for current planet
  const cities = locationsByPlanet[planetCameraTarget] || {
    "-": { lat: null, long: null },
  };

  const [, set] = useControls(
    () => ({
      Planet: {
        value: planetCameraTarget,
        options: ["Earth", "Moon", "Mars", "Sun", "Mercury", "Venus"],
        onChange: setPlanetCameraTarget,
      },
      "Follow planet rotation": {
        value: followPlanetRotation,
        onChange: setFollowPlanetRotation,
      },
      "Show ground": { value: showGround, onChange: setShowGround },
      Location: {
        value: "-",
        options: Object.keys(cities),
        onChange: (cityName) => {
          const city = cities[cityName];
          // Add safety check
          if (city && city.lat !== null && city.long !== null) {
            isUpdatingFromCity.current = true;
            setPlanCamLat(city.lat);
            setPlanCamLong(city.long);
            set({ Latitude: city.lat, Longitude: city.long });
            setTimeout(() => {
              isUpdatingFromCity.current = false;
            }, 100);
          }
        },
      },
      Latitude: {
        value: planCamLat,
        hint: "Latitude in degrees (-90 to 90)",
        max: 90,
        min: -90,
        step: 0.01,
        onChange: (v) => {
          setPlanCamLat(v);
          if (!isUpdatingFromCity.current) {
            set({ Location: "-" });
          }
        },
      },
      Longitude: {
        value: planCamLong,
        hint: "Longitude in degrees (-180 to 180)",
        max: 180,
        min: -180,
        step: 0.01,
        onChange: (v) => {
          setPlanCamLong(v);
          if (!isUpdatingFromCity.current) {
            set({ Location: "-" });
          }
        },
      },
      "Height (km)": {
        value: 0,
        hint: "Height above planet surface in km",
        max: 30000,
        min: -10000,
        step: 1,
        onChange: (value) => setPlanCamHeight(value + planetRadiusKm),
      },
      Angle: {
        value: planCamAngle,
        hint: "Vertical viewing angle",
        max: 90,
        min: -90,
        step: 0.1,
        onChange: setPlanCamAngle,
      },
      Direction: {
        value: planCamDirection,
        hint: "Compass direction",
        max: 360,
        min: 0,
        step: 0.1,
        onChange: setPlanCamDirection,
      },
      "Phone sky": folder(
        {
          "Start / stop phone sky": button(() => phoneSkyRef.current.toggle()),
          "Compass adjustment": {
            value: phoneSky.compassOffset,
            min: -180,
            max: 180,
            step: 1,
            hint: "Manual horizontal calibration; accuracy depends on the phone and surroundings.",
            onChange: (value) => phoneSkyRef.current.adjustCompass(value),
          },
          "Phone sky status": { value: "Disabled", disabled: true },
          "Phone sky location": { value: "", disabled: true },
        },
        { collapsed: true }
      ),
      Analemma: folder(
        {
          "Show analemma": {
            value: false,
            hint: "Display sampled Sun positions from the selected Earth location.",
            onChange: (value) =>
              usePlanetCameraStore.getState().setAnalemmaVisible(value),
          },
          Year: {
            value: analemmaValues.current.year,
            min: 1600,
            max: 9998,
            step: 1,
            onChange: (value) => {
              analemmaValues.current.year = value;
            },
          },
          "Local hour": {
            value: 12,
            min: 0,
            max: 23.99,
            step: 0.25,
            hint: "Same clock time every day; 12 = noon.",
            onChange: (value) => {
              analemmaValues.current.hour = value;
            },
          },
          "UTC offset (hours)": {
            value: analemmaValues.current.utcOffset,
            min: -12,
            max: 14,
            step: 0.25,
            hint: "Fixed offset: Argentina = -3. No daylight-saving changes.",
            onChange: (value) => {
              analemmaValues.current.utcOffset = value;
            },
          },
          "Interval (days)": {
            value: 7,
            options: { Daily: 1, "Every 3 days": 3, Weekly: 7 },
            onChange: (value) => {
              analemmaValues.current.stepDays = value;
            },
          },
          "Generate analemma": button(() => {
            usePlanetCameraStore.getState().setFollowPlanetRotation(true);
            set({ "Follow planet rotation": true });
            usePlanetCameraStore
              .getState()
              .requestAnalemma({ ...analemmaValues.current });
            set({ "Show analemma": true });
            usePlanetCameraStore.getState().setAnalemmaVisible(true);
          }),
        },
        { collapsed: true }
      ),
      Zoom: {
        value: planCamZoom,
        hint: "Zoom level",
        max: 120,
        min: 1,
        step: 0.1,
        onChange: (v) => {
          setPlanCamZoom(v);
        },
      },
    }),
    { store: plancamUIStore },
    [planetRadiusKm, surfaceHeight, planetCameraTarget]
  );

  const handleMapUpdate = (newLat, newLong) => {
    setPlanCamLat(newLat);
    setPlanCamLong(newLong);
    // Push the changes to Leva and blank the Location dropdown
    set({ Latitude: newLat, Longitude: newLong, Location: "-" });
  };

  useEffect(() => {
    set({
      "Phone sky status": phoneSky.status || "Disabled",
      "Phone sky location": phoneSky.enabled ? phoneSky.locationStatus : "",
    });
  }, [set, phoneSky.enabled, phoneSky.status, phoneSky.locationStatus]);

  // Keep the controls in step with location and orientation updates from the phone.
  useEffect(() => {
    return usePlanetCameraStore.subscribe((state, previous) => {
      const values = {};
      if (state.planCamLat !== previous.planCamLat)
        values.Latitude = state.planCamLat;
      if (state.planCamLong !== previous.planCamLong)
        values.Longitude = state.planCamLong;
      if (state.planCamAngle !== previous.planCamAngle)
        values.Angle = state.planCamAngle;
      if (state.planCamDirection !== previous.planCamDirection)
        values.Direction = state.planCamDirection;
      if (Object.keys(values).length) set(values);
    });
  }, [set]);

  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = document.getElementById("canvas");
    if (canvas) {
      canvasRef.current = canvas;
      canvas.style.touchAction = "none";
    }
  }, []);

  useGesture(
    {
      onDrag: planetCamera
        ? ({ delta: [dx, dy] }) => {
            const sensitivity = 0.002 * planCamFov;

            const angle = planCamAngle + dy * sensitivity;
            if (angle <= 90 && angle >= -90) {
              setPlanCamAngle(angle);
              set({ Angle: angle });
            }
            let direction = planCamDirection - dx * sensitivity;
            if (direction > 360) direction -= 360;
            if (direction < 0) direction += 360;
            setPlanCamDirection(direction);
            set({ Direction: direction });
          }
        : () => {},

      onWheel: planetCamera
        ? ({ delta: [, dy] }) => {
            const sensitivity = 0.02;
            const newZoom = planCamZoom - dy * sensitivity;
            if (newZoom <= 120 && newZoom >= 1) {
              setPlanCamZoom(newZoom);
              set({ Zoom: newZoom });
            }
          }
        : () => {},
    },
    {
      target: canvasRef.current,
      eventOptions: { passive: false },
    }
  );

  return createPortal(
    <>
      {planetCamera && (
        <div className="plancam-div">
          <Leva
            store={plancamUIStore}
            titleBar={{ drag: true, title: "Planet camera", filter: false }} // Drag is back!
            fill={false}
            hideCopyButton
            theme={{
              sizes: {
                rootWidth: "320px",
                controlWidth: "155px",
                numberInputMinWidth: "60px",
              },
              fontSizes: {
                root: "12px",
              },
              fonts: {
                mono: "",
              },
              colors: {
                highlight1: "#FFFFFF",
                highlight2: "#FFFFFF",
              },
            }}
          />
        </div>
      )}
      <PlanetCameraMapHUD onPositionUpdate={handleMapUpdate} />
    </>,
    document.body
  );
};

export default PlanetCameraUI;
