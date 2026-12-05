import { z } from "zod";

type ListedTool = { name: string; description: string; input: z.ZodType };

/** JSON Schema of what a caller sends: transforms are skipped, and a type JSON Schema lacks (a date) is left open. */
export function inputJsonSchema(input: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(input, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
}

/** The `tools/list` entries. A tool whose schema still cannot convert is left out, so the rest stay listed. */
export function listTools(tools: ListedTool[]) {
  return tools.flatMap((t) => {
    try {
      return [{ name: t.name, description: t.description, inputSchema: inputJsonSchema(t.input) }];
    } catch (err) {
      console.error(`[mcp] tool ${t.name} left out of tools/list: its input schema cannot convert`, err);
      return [];
    }
  });
}
