import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.NODE_ENV === 'production' ? "standalone" : undefined,

  // Turbopack configuration (Next.js 16 default bundler)
  // Empty config to silence warning about webpack config without turbopack config
  turbopack: {},

  // Webpack configuration (fallback for --webpack flag)
  webpack: (config, { isServer, nextRuntime }) => {
    // Exclude argon2 from Edge Runtime bundle (Webpack)
    // Middleware only checks JWT sessions, never hashes passwords
    if (isServer && nextRuntime === 'edge') {
      config.resolve.alias = {
        ...config.resolve.alias,
        '@node-rs/argon2': false,
        '@node-rs/argon2-wasm32-wasi': false,
      }
    }
    return config
  },
};

export default nextConfig;
