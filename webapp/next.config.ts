import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const cloudflareStub = path.join(root, "stubs", "cloudflare-workers.ts");
// Solo Netlify: in Vinext/Cloudflare l'alias spezzerebbe WorkerEntrypoint del connector preview.
const netlifyHost = Boolean(process.env.NETLIFY || process.env.KEBAB_HOST === "netlify");

const nextConfig: NextConfig = {
  // Netlify builds use the OpenNext adapter; Cloudflare Vinext keeps its own path.
  serverExternalPackages: ["@netlify/blobs"],
  ...(netlifyHost
    ? {
        turbopack: {
          resolveAlias: {
            "cloudflare:workers": "./stubs/cloudflare-workers.ts",
          },
        },
        webpack: (config: { resolve: { alias?: Record<string, string> } }) => {
          config.resolve.alias = {
            ...config.resolve.alias,
            "cloudflare:workers": cloudflareStub,
          };
          return config;
        },
      }
    : {}),
};

export default nextConfig;
