// Loads the site's data files (which assign to window.PLAN) into Node, in index.html order.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export function loadPlan() {
  const html = readFileSync(join(root, "index.html"), "utf8");
  const srcs = [...html.matchAll(/<script src="(assets\/js\/data\/[^"?]+)[^"]*"/g)].map((m) => m[1]);
  const ctx = vm.createContext({ console });
  ctx.window = ctx; // like a browser: window.PLAN is also the global PLAN
  for (const s of srcs) vm.runInContext(readFileSync(join(root, s), "utf8"), ctx, { filename: s });
  return { PLAN: ctx.PLAN, srcs };
}
