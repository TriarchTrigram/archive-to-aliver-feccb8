/** Where the account page keeps uploaded photos in the app's storage, and the route that serves them. */
export const ACCOUNT_PHOTO_PREFIX = "account/photos/";
export const ACCOUNT_PHOTO_ROUTE = "/auth/account/photo/";

// Where a stored account picture may point: the app's file route, the account page's own, or Google's photo host.
const STORED_PHOTO_ROUTES = ["/api/files/", ACCOUNT_PHOTO_ROUTE];
const GOOGLE_PHOTO_HOST = /^lh\d\.googleusercontent\.com$/;

/**
 * An account picture is an address every viewer's browser fetches with their own session,
 * so only a picture this app stores, or the Google photo from sign-in, is saved or shown.
 */
export function safeAccountPhoto(image: string | null | undefined): string | null {
  if (!image) return null;
  let url: URL;
  try {
    url = new URL(image, "https://app.invalid");
  } catch {
    return null;
  }
  if (image.startsWith("/")) {
    // Resolved first, so `..` and `\` cannot walk out of the route or off the app.
    const inApp = url.origin === "https://app.invalid";
    return inApp && STORED_PHOTO_ROUTES.some((route) => url.pathname.startsWith(route)) ? image : null;
  }
  const plainHttps = url.protocol === "https:" && !url.port && !url.username && !url.password;
  return plainHttps && GOOGLE_PHOTO_HOST.test(url.hostname) ? image : null;
}
