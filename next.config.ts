import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  experimental: { agentUpgrade: "security" },
  images: { remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org" }] },
};
export default nextConfig;