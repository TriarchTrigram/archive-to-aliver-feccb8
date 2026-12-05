/**
 * Release switches. The app declares its features in `app/features.ts`; the platform holds each
 * one's position (Off, App preview only, Beta testers, Everyone) and stamps it on every request.
 */
import { isDev, isDraft } from "./context";
import { requestStore } from "./request-context";

export type FeaturePosition = "off" | "preview" | "beta" | "everyone";

export interface FeatureDefinition {
  /** What the app builder sees on the Release switches page. */
  name: string;
  /** Paths that belong to the feature: `/app/plans` is that page, `/app/plans/*` everything under it too. */
  routes?: string[];
  /** Names from `app/schedules.ts` of the scheduled jobs that belong to the feature. */
  schedules?: string[];
  /** Where a new switch starts. Leave unset for unfinished work; `everyone` only for an area app users already have. */
  startsAt?: "everyone" | "off";
}

/** The app's feature keys, filled in by the `declare module` block in `app/features.ts`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface FeatureRegistry {}

export type FeatureKey = keyof FeatureRegistry extends never ? string : keyof FeatureRegistry & string;

const KEY = /^[a-z][a-z0-9_]{0,39}$/;

/** Declare the app's features. Keys are lowercase with underscores and never change once published. */
export function defineFeatures<const T extends Record<string, FeatureDefinition>>(features: T): T {
  for (const key of Object.keys(features)) {
    if (!KEY.test(key)) throw new Error(`Feature key "${key}" must be lowercase letters, digits and underscores`);
  }
  return features;
}

const RELEASE_HEADER = "x-stencil-release";

/** Which declared features this request may see; the worker entry opens it for every request. */
export const featureView = requestStore<ReadonlyMap<string, boolean>>();

/** Who a feature's background work reaches on this copy of the app: its scheduled jobs and the emails sent for it. */
export type FeatureAudience = "nobody" | "beta" | "everyone";

/** The app's declaration and each feature's audience; the worker entry opens it for every request. */
export const featureWork = requestStore<{
  declared: Record<string, FeatureDefinition>;
  audience: ReadonlyMap<string, FeatureAudience>;
}>();

const warned = new Set<string>();

/** Every declared feature's position as the platform stamped it; one that cannot be read counts as App preview only. */
function readPositions(
  request: Request,
  env: Env,
  declared: Record<string, FeatureDefinition>,
): Map<string, FeaturePosition> {
  const out = new Map<string, FeaturePosition>();
  const keys = Object.keys(declared);
  if (keys.length === 0) return out;
  let positions: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(request.headers.get(RELEASE_HEADER) ?? "{}");
    if (parsed && typeof parsed === "object") positions = parsed as Record<string, unknown>;
  } catch (err) {
    console.warn("[features] release positions unreadable; every feature is treated as App preview only:", err);
  }
  for (const key of keys) {
    const position = positions[key];
    if (position === "off" || position === "preview" || position === "beta" || position === "everyone") {
      out.set(key, position);
      continue;
    }
    if (!isDev(env) && !warned.has(key)) {
      warned.add(key);
      console.warn(`[features] no release position for feature ${key}; treating it as App preview only`);
    }
    out.set(key, "preview");
  }
  return out;
}

/**
 * Decide every declared feature for one request. A position that cannot be read counts as
 * App preview only: visible to the app builder in the App preview, hidden on the Published app.
 * `passesBeta` says whether this viewer sees a feature at Beta testers on the Published app;
 * it is asked at most once, and only when a declared feature sits there.
 */
export async function resolveFeatures(
  request: Request,
  env: Env,
  declared: Record<string, FeatureDefinition>,
  passesBeta: () => Promise<boolean>,
): Promise<ReadonlyMap<string, boolean>> {
  const view = new Map<string, boolean>();
  const positions = readPositions(request, env, declared);
  const draft = isDraft(env);
  const beta = !draft && [...positions.values()].includes("beta") && (await passesBeta());
  for (const [key, position] of positions) {
    view.set(key, position === "everyone" || (position !== "off" && draft) || (position === "beta" && beta));
  }
  return view;
}

/**
 * Who each declared feature's background work reaches. The App preview reaches everyone
 * unless the feature is Off; the Published app reaches nobody until Beta testers or Everyone.
 */
export function featureAudiences(
  request: Request,
  env: Env,
  declared: Record<string, FeatureDefinition>,
): ReadonlyMap<string, FeatureAudience> {
  const draft = isDraft(env);
  const audience = new Map<string, FeatureAudience>();
  for (const [key, position] of readPositions(request, env, declared)) {
    if (position === "off" || (position === "preview" && !draft)) audience.set(key, "nobody");
    else audience.set(key, position === "beta" && !draft ? "beta" : "everyone");
  }
  return audience;
}

/** A path as routes are compared: decoded, lowercase, single slashes, no trailing slash. */
export function comparablePath(pathname: string): string {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // A path that will not decode is compared as it arrived.
  }
  return path.toLowerCase().replace(/\/+/g, "/").replace(/(.)\/$/, "$1");
}

/** The first feature in `keys` whose `routes` cover the path, or null. */
export function featureAtPath(
  pathname: string,
  declared: Record<string, FeatureDefinition>,
  keys: Iterable<string>,
): string | null {
  const path = comparablePath(pathname);
  for (const key of keys) {
    for (const route of declared[key]?.routes ?? []) {
      const pattern = comparablePath(route);
      if (pattern.endsWith("/*")) {
        const base = pattern.slice(0, -2);
        if (path === base || path.startsWith(`${base}/`)) return key;
      } else if (path === pattern) return key;
    }
  }
  return null;
}

/**
 * Whether the person making this request can see the feature. Call it in the loader of a
 * page shared with people who lack the feature: skip the feature's reads when it is false
 * and return the boolean for `<Feature>` to draw by.
 */
export function hasFeature(key: FeatureKey): boolean {
  return featureView.getStore()?.get(key) ?? false;
}

/** Guard an action or loader that serves the feature from a shared route: answers "not found" when it is hidden. */
export function requireFeature(key: FeatureKey): void {
  if (!hasFeature(key)) throw new Response("Not Found", { status: 404, statusText: "Not Found" });
}

/**
 * Who the feature's background work may reach here. Ask it in a scheduled job that does
 * per-person work for the feature; at `beta`, act only for beta testers and Admin-role app users.
 */
export function featureAudience(key: FeatureKey): FeatureAudience {
  return featureWork.getStore()?.audience.get(key) ?? "nobody";
}

/** The feature whose `schedules` lists this scheduled job, or null. */
export function featureOfSchedule(name: string): FeatureKey | null {
  const declared = featureWork.getStore()?.declared ?? {};
  const key = Object.keys(declared).find((k) => declared[k]?.schedules?.includes(name));
  return (key as FeatureKey | undefined) ?? null;
}
