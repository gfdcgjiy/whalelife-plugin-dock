import type { Context } from "whalelife";
import { DockStore } from "./lib/model.ts";
import { registerTools } from "./lib/tools.ts";
import { registerWeb } from "./lib/web.ts";

export async function apply(ctx: Context): Promise<void> {
  const store = new DockStore({ load: () => ctx.config.read<unknown>("dock.json").catch(() => ({})), save: (d) => ctx.config.save("dock.json", d) });
  await store.init();
  registerTools(ctx, store);
  registerWeb(ctx, store);
  const info = await store.info();
  ctx.logger.info("鱼塘码头已启用", { peer: info.peerId, sharedDir: info.sharedDir });
}