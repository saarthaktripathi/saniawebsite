import type { ModelVariant } from "./builders";

/** Spotlight tint per model (brand tones, config/brand.ts). Kept apart from the Three.js builders
 * so server pages can read it without pulling in the 3D bundle. */
export const MODEL_ACCENTS: Record<ModelVariant, string> = {
  international: "#19B194",
  corporate: "#5E6CCE",
  "educational-institutions": "#868FDA",
  "training-institutes": "#ED5735",
  "job-mitra-franchise": "#5358A6",
  recruitment: "#3A4AC0",
  technology: "#19B194",
  "talent-network": "#3A4AC0",
  "campus-network": "#868FDA",
  "employer-services": "#19B194",
  "partner-ecosystem": "#B7D437",
};
