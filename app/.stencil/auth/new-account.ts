import { sanitizeAttribution } from "./attribution";

/** How an account was made, as stored in `user.created_via`. */
export type CreatedVia = "signup" | "import";

/** The row a platform grant creates for an address with no account yet. The
 *  relayed attribution is untrusted: it is stored only when it re-validates. */
export function newAccountData(
  email: string,
  name: string,
  signupAttribution: string | undefined,
  emailVerified = false,
  createdVia: CreatedVia = "signup",
): { email: string; name: string; emailVerified: boolean; signupAttribution?: string; createdVia?: "import" } {
  const attribution = sanitizeAttribution(signupAttribution);
  return {
    email,
    name,
    emailVerified,
    ...(attribution ? { signupAttribution: attribution } : {}),
    // A sign-up names nothing and takes the column's default.
    ...(createdVia === "import" ? { createdVia } : {}),
  };
}
