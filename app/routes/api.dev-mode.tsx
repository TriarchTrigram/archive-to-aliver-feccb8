import { z } from "zod";
import { limitVisitor } from "~stencil/form-guard";
import { secret } from "~stencil/secrets";
import type { Route } from "./+types/api.dev-mode";

const Body = z.object({ code: z.string().max(20) });

export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const limit = await limitVisitor(env, request, { name: "dev-mode" });
  if (!limit.ok) return Response.json({ ok: false, reason: "wrong" }, { status: 429 });
  const { devCodeKind } = await import("~/game/lib/dev-code.server");
  try {
    const parsed = Body.safeParse(await request.json());
    const kind = parsed.success ? devCodeKind(parsed.data.code, secret(env, "DEV_UNLOCK_ALL_CODE")) : null;
    if (!kind) return Response.json({ ok: false, reason: "wrong" }, { status: 400 });
    return Response.json({ ok: true, all: kind === "all" });
  } catch {
    return Response.json({ ok: false, reason: "wrong" }, { status: 400 });
  }
}
