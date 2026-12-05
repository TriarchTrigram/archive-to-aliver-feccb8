import { defineFeatures } from "~stencil/features";

// Features the app builder releases from More › Settings in Stencil, with no build.
const features = defineFeatures({});

export default features;

declare module "~stencil/features" {
  interface FeatureRegistry extends Record<keyof typeof features, true> {}
}
