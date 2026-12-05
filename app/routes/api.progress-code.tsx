import { z } from "zod";
import { system } from "~stencil/data";
import { limitVisitor } from "~stencil/form-guard";
import { CODE_LENGTH, MAX_SAVE_CHARS, SAVE_KEYS, normalizeCode, type ProgressSave } from "~/game/lib/progress-code";
import type { Route } from "./+types/api.progress-code";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[(bytes[i] ?? 0) % ALPHABET.length] ?? "A";
  return out;
}

async function hashCode(code: string): Promise<string> {
  const data = new TextEncoder().encode(`progress-code:${code}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

const Save = z.record(z.string(), z.string().max(MAX_SAVE_CHARS)).transform((raw) => {
  const save: ProgressSave = {};
  for (const key of SAVE_KEYS) {
    const v = raw[key];
    if (typeof v !== "string") continue;
    try {
      JSON.parse(v);
      save[key] = v;
    } catch {
      // skip malformed entries
    }
  }
  return save;
});

const Code = z.string().max(40).transform(normalizeCode).pipe(z.string().length(CODE_LENGTH));

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), code: Code.optional(), save: Save }),
  z.object({ action: z.literal("load"), code: Code }),
]);

const refuse = (reason: string) => Response.json({ ok: false, reason }, { status: reason === "failed" ? 500 : 400 });

export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const limit = await limitVisitor(env, request, { name: "progress-code", maxBodyBytes: 600_000 });
  if (!limit.ok) return refuse("wrong");
  let body: z.infer<typeof Body>;
  try {
    const parsed = Body.safeParse(await request.json());
    if (!parsed.success) return refuse("wrong");
    body = parsed.data;
  } catch {
    return refuse("wrong");
  }
  const db = system(env).from("progress_saves");
  try {
    if (body.action === "load") {
      const [row] = await db.list({ where: { codeHash: await hashCode(body.code) }, limit: 1 });
      if (!row) return refuse("wrong");
      const save = Save.safeParse(row.save);
      return Response.json({ ok: true, code: body.code, save: save.success ? save.data : {} });
    }
    if (body.code) {
      const [row] = await db.list({ where: { codeHash: await hashCode(body.code) }, limit: 1 });
      if (!row) return refuse("wrong");
      await db.update(row.id, { save: body.save });
      return Response.json({ ok: true, code: body.code });
    }
    const newCode = generateCode(CODE_LENGTH);
    await db.create({ codeHash: await hashCode(newCode), save: body.save });
    return Response.json({ ok: true, code: newCode });
  } catch (error) {
    console.error("progress code failed", body.action, error);
    return refuse("failed");
  }
}
