import { Ion } from "cesium";

export const cesiumService = {
  initializeToken(): string {
    const token = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN;
    if (!token) {
      console.warn("NEXT_PUBLIC_CESIUM_ION_TOKEN is not defined in the environment.");
      return "";
    }
    Ion.defaultAccessToken = token;
    return token;
  },

  getTerrainAssetId(): number {
    return 1; // Cesium World Terrain asset ID is 1
  },

  getBuildingsAssetId(): number {
    return 96188; // Cesium OSM Buildings asset ID is 96188
  },

  getDefaultSceneSettings() {
    return {
      enableLighting: true,
      enableAtmosphere: true,
      enableShadows: true,
      enableTimeline: false,
      enableAnimation: false,
    };
  }
};
