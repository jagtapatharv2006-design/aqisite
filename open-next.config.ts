// default open-next.config.ts — no incremental-cache override (no R2/KV bucket provisioned).
// OpenWeather calls still get Next's normal per-request fetch dedup; add r2-incremental-cache
// here (see https://opennext.js.org/cloudflare/caching) if the 10-minute revalidate window
// needs to survive across requests/deploys.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
