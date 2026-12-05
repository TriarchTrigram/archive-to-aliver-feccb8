import { ensureRoleTable } from "./roles";

// The app's beta testers: the app users who see a feature whose Release switch is at Beta
// testers. The mark is held by account, set on the Stencil Users page or when an account is
// created through an invite, and never matched against an email address.
const TABLE_DDL =
  "CREATE TABLE IF NOT EXISTS `app_beta_tester` (`user_id` text PRIMARY KEY NOT NULL, `added_at` integer NOT NULL);";

/** Set by the platform on a request whose sign-up an invite authorized. */
const INVITED_HEADER = "x-stencil-invited";

let ensured = false;

async function ensureTable(env: Env): Promise<void> {
  if (ensured) return;
  await env.DB.prepare(TABLE_DDL).run();
  ensured = true;
}

export async function isBetaTester(env: Env, userId: string): Promise<boolean> {
  await ensureTable(env);
  const row = await env.DB.prepare("SELECT 1 AS hit FROM `app_beta_tester` WHERE `user_id` = ?").bind(userId).first();
  return row != null;
}

/** The lowercase email addresses of everyone who passes the Beta testers position: marked
 *  app users and app users with the Admin role. */
export async function betaAudienceEmails(env: Env): Promise<Set<string>> {
  await Promise.all([ensureTable(env), ensureRoleTable(env)]);
  const { results } = await env.DB.prepare(
    "SELECT lower(`email`) AS email FROM `user` WHERE `id` IN (SELECT `user_id` FROM `app_beta_tester`) " +
      "OR `id` IN (SELECT `user_id` FROM `app_role` WHERE `role` = 'admin')",
  ).all<{ email: string }>();
  return new Set(results.map((row) => row.email));
}

/** Mark a new account as a beta tester when its sign-up came through an invite. A failure
 *  is reported and never fails the sign-up. */
export async function markInvitedTester(env: Env, userId: string, hookCtx: unknown): Promise<void> {
  const endpoint = hookCtx as { request?: Request; headers?: Headers } | null | undefined;
  if ((endpoint?.request?.headers ?? endpoint?.headers)?.get(INVITED_HEADER) !== "1") return;
  try {
    await ensureTable(env);
    await env.DB.prepare("INSERT OR IGNORE INTO `app_beta_tester` (`user_id`, `added_at`) VALUES (?, ?)")
      .bind(userId, Date.now())
      .run();
  } catch (err) {
    console.error(`[features] invited app user ${userId} was not marked as a beta tester:`, err);
  }
}
