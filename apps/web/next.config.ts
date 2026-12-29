import type { NextConfig } from "next";
import path from "path";

const apiOrigin = process.env.API_ORIGIN ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  // Required for the Docker "standalone" image.
  output: "standalone",
  // In a monorepo, trace files from the repo root.
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // Transpile the shared workspace package.
  transpilePackages: ["@repo/types"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiOrigin}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
