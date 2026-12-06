import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // cacheComponents/partialPrefetching removed: the Cloudflare Workers runtime's setTimeout()
  // doesn't fully support what Cache Components needs, and requests hang until Cloudflare
  // kills them ("Workers runtime canceled this request... detected that your Worker's code
  // had hung"). Nothing in this app uses "use cache" or PPR APIs, so this is a no-op otherwise.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
