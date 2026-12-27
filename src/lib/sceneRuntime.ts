// Only imported once a scene is near the viewport and WebGL is usable.
export * as THREE from "three";
export { buildHyperCpuAssembly } from "./cpu3d";
export { buildNacaWingGeometry, createPressureShaderMaterial } from "./naca3d";
export {
  attachOrbitDrag,
  createCarbonWeaveTexture,
  createStudioEnvironment,
  disposeObject3D,
  getCappedPixelRatio,
  isMobileViewport,
  observeScrollProgress,
  stepCriticallyDamped,
} from "./threeUtils";
