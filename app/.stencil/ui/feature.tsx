import type { ReactNode } from "react";
import type { FeatureKey } from "../features";

/**
 * Draws its children only when the feature is visible to this person. `on` is the boolean
 * the page's loader got from `hasFeature`; `name` says which feature the section belongs to.
 */
export function Feature({ on, children }: { name: FeatureKey; on: boolean; children: ReactNode }) {
  return on ? <>{children}</> : null;
}
