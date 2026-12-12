import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// Every page is prerendered at build time, and the daily deploy rebuilds
// them. Without an incremental cache the worker rendered each one again on
// every request (`x-nextjs-cache: MISS`). Serving the build's prerendered
// pages from the static assets, and answering them before the Next server
// loads, removes that render from the response time.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
