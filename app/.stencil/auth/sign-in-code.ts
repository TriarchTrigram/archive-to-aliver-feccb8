import { getTenantBranding } from "../tenant";
import { sendAuthEmail } from "./auth-email";

/**
 * Email a one-time sign-in code. On an app user's own subdomain that has branding, the
 * email carries that name in place of the app's: the people signing in there know the
 * community they joined, not the app it runs on.
 */
export async function sendSignInCode(
  env: Env,
  request: Request | undefined,
  email: string,
  otp: string,
): Promise<void> {
  let name: string | undefined;
  if (request) {
    try {
      name = (await getTenantBranding(request, env))?.name;
    } catch (err) {
      // The code matters more than whose name is on it: send under the app's name.
      console.warn("[auth] subdomain branding read failed, sign-in code sent under the app's name:", err);
    }
  }
  await sendAuthEmail(env, email, {
    subject: "Your {{app_name}} sign-in code",
    heading: "Your sign-in code",
    intro: "Enter this code to continue. It expires in 5 minutes.",
    code: otp,
    footer: "If you didn't request this, you can safely ignore this email.",
    origin: request ? new URL(request.url).origin : undefined,
    name,
  });
}
