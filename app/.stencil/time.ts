/** Cookie the browser writes with its own IANA zone; the worker prefers it over the connection's. */
export const VIEWER_TIME_ZONE_COOKIE = "stencil_tz";

/** Display-preference writes; never authentication cookies.
 * Refresh the original Lax cookie first so same-site embeds cannot retain a stale
 * unpartitioned value ahead of the partitioned value in the Cookie header.
 * Cross-site HTTPS embeds also need a partitioned cookie; their Lax write is blocked.
 * Top-level and HTTP behavior remains byte-identical to the original preference. */
export function viewerTimeZoneCookies(zone: string, embedded: boolean, secure: boolean): string[] {
  if (!isValidTimeZone(zone)) throw new Error("Invalid viewer timezone");
  const preference = `${VIEWER_TIME_ZONE_COOKIE}=${encodeURIComponent(zone)}; path=/; max-age=31536000`;
  const cookies = [`${preference}; samesite=lax`];
  if (embedded && secure) cookies.push(`${preference}; samesite=none; secure; partitioned`);
  return cookies;
}

export function isValidTimeZone(zone: string | undefined): zone is string {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

/**
 * The viewer's IANA timezone for one request: the zone the browser reported in
 * its cookie, else Cloudflare's IP-derived zone, else UTC. Called once per
 * request by the worker entry; loaders read `context.viewerTimeZone`.
 */
export function resolveViewerTimeZone(request: Request): string {
  const fromBrowser = readCookie(request, VIEWER_TIME_ZONE_COOKIE);
  if (isValidTimeZone(fromBrowser)) return fromBrowser;
  // A deployed app's requests carry no `request.cf`; the platform sends the zone in a header.
  const zone =
    request.headers.get("x-stencil-timezone") ??
    (request as Request & { cf?: { timezone?: string } }).cf?.timezone;
  return isValidTimeZone(zone) ? zone : "UTC";
}

/** A moment in time: epoch milliseconds, a `Date`, or the text a stored row holds. */
export type Instant = number | Date | string;

const ZONELESS_DATE_TIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

// Stored text without a zone ("2026-09-07 15:30:00", what the database stamps rows with)
// is UTC. `new Date()` would read it as local time, which differs between server and browser.
function toInstant(at: Instant): number | Date {
  if (typeof at !== "string") return at;
  const text = at.trim();
  const ms = Date.parse(ZONELESS_DATE_TIME.test(text) ? `${text.replace(" ", "T")}Z` : text);
  if (Number.isNaN(ms)) throw new RangeError(`~stencil/time: not a date: ${JSON.stringify(at)}`);
  return ms;
}

/**
 * The calendar date at `at` in `timeZone`, as `YYYY-MM-DD` — what "today" means
 * to the person in that zone. Pass the loader's clock: `todayInZone(timeZone, nowMs)`.
 */
export function todayInZone(
  timeZone: string,
  at: Instant = Date.now(),
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(toInstant(at));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * The hour of the day (0–23) at `at` in `timeZone` — for "Good morning" and
 * anything else keyed to the time of day where the viewer is.
 */
export function hourInZone(
  timeZone: string,
  at: Instant = Date.now(),
): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hourCycle: "h23",
  }).format(toInstant(at));
  return Number(hour);
}

/** The page's language and every language the app speaks: `useLocale()` in a component, `context` in a loader. */
export type ViewerLocale = { locale: string; locales: string[] };

/**
 * What a formatter writes in: `ViewerLocale` for the page's language, or a fixed code with
 * its region ("pt-BR", "en-GB") for an app that speaks one language. Left out, it is en-US.
 */
export type FormatLocale = ViewerLocale | string;

// Never the runtime's own language, which differs between the server and the browser.
function formatLocale(locale: FormatLocale | undefined): string {
  if (typeof locale === "string") return locale;
  return locale?.locale ?? "en-US";
}

/**
 * A date formatted in an explicit zone, e.g. "Sep 7, 2026". Pass `locale` to write it
 * in the page's language ("7. Sept. 2026") or the app's own ("7 Sept 2026" for "en-GB").
 */
export function formatDateInZone(
  at: Instant,
  timeZone: string,
  options?: Intl.DateTimeFormatOptions,
  locale?: FormatLocale,
): string {
  return new Intl.DateTimeFormat(formatLocale(locale), {
    timeZone,
    ...(options ?? { month: "short", day: "numeric", year: "numeric" }),
  }).format(toInstant(at));
}

/**
 * A time of day formatted in an explicit zone, labelled with it by default,
 * e.g. "3:30 PM EDT" — so a time shown to someone in another zone stays readable.
 */
export function formatTimeInZone(
  at: Instant,
  timeZone: string,
  options?: Intl.DateTimeFormatOptions,
  locale?: FormatLocale,
): string {
  return new Intl.DateTimeFormat(formatLocale(locale), {
    timeZone,
    ...(options ?? {
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }),
  }).format(toInstant(at));
}

/**
 * A date and time together in an explicit zone, e.g. "Sep 7, 2026, 3:30 PM EDT" —
 * the default for a stored timestamp shown to an app user.
 */
export function formatDateTimeInZone(
  at: Instant,
  timeZone: string,
  options?: Intl.DateTimeFormatOptions,
  locale?: FormatLocale,
): string {
  return new Intl.DateTimeFormat(formatLocale(locale), {
    timeZone,
    ...(options ?? {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }),
  }).format(toInstant(at));
}

/**
 * A number in the page's language, e.g. "1,234.5", or "1.234,5" on a German page or
 * with "de-DE". `options` covers currency, percent and rounding.
 */
export function formatNumberInLocale(
  value: number,
  locale: FormatLocale | undefined,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(formatLocale(locale), options).format(value);
}

/**
 * An amount of money in its own currency: formatMoney(1234.5, "EUR") → "€1,234.50".
 * `currency` is the ISO 4217 code the record or the app's settings store, `amount` is in
 * whole units (12.5, not 1250 cents), and an amount nobody gave prints as "€—". `locale`
 * sets the number style: "R$ 1.234,50" with "pt-BR".
 */
export function formatMoney(
  amount: number | null | undefined,
  currency: string,
  locale?: FormatLocale,
): string {
  const format = new Intl.NumberFormat(formatLocale(locale), { style: "currency", currency });
  if (amount != null) return format.format(amount);
  return format
    .formatToParts(0)
    .map((part) => (part.type === "integer" ? "—" : part.type === "decimal" || part.type === "fraction" ? "" : part.value))
    .join("");
}
