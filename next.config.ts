import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.NODE_ENV === 'production' ? "standalone" : undefined,

  // Turbopack is the default bundler in Next.js 16
  // No custom configuration needed - Turbopack handles edge runtime automatically
};

export default nextConfig;
