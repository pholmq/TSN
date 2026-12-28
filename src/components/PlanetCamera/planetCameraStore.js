import { create } from "zustand";

export const usePlanetCameraStore = create((set) => ({
  planetCameraTarget: "Earth",
  setPlanetCameraTarget: (v) => set({ planetCameraTarget: v }),

  // Toggle for following planet rotation
  followPlanetRotation: true,
  setFollowPlanetRotation: (v) => set({ followPlanetRotation: v }),

  planCamLat: 0,
  setPlanCamLat: (v) => set({ planCamLat: v }),

  planCamLong: 0,
  setPlanCamLong: (v) => set({ planCamLong: v }),

  planCamHeight: 6370.002,
  setPlanCamHeight: (v) => set({ planCamHeight: v }),

  planCamAngle: 0,
  setPlanCamAngle: (v) => set({ planCamAngle: v }),

  planCamDirection: 0,
  setPlanCamDirection: (v) => set({ planCamDirection: v }),

  mobileOrientation: null,

  analemmaRequest: null,
  requestAnalemma: (options) =>
    set({ analemmaRequest: { ...options, id: Date.now() } }),
  analemmaVisible: false,
  setAnalemmaVisible: (visible) => set({ analemmaVisible: visible }),

  planCamFov: 41,
  setPlanCamFov: (v) => set({ planCamFov: v }),

  planCamFar: 10000,
  setPlanCamFar: (v) => set({ planCamFar: v }),

  showGround: true,
  setShowGround: (v) => set({ showGround: v }),

  groundSize: 154,

  groundHeight: 0,
}));
