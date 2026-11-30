import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const cloudflareStub = path.join(root, "stubs", "cloudflare-workers.ts");

const nextConfig: NextConfig = {
  // Netlify builds use the OpenNext adapter; Cloudflare Vinext keeps its own path.
  serverExternalPackages: ["@netlify/blobs"],
  turbopack: {
    resolveAlias: {
      "cloudflare:workers": "./stubs/cloudflare-workers.ts",
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "cloudflare:workers": cloudflareStub,
    };
    return config;
  },
};

export default nextConfig;
