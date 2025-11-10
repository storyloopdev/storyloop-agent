import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.NODE_ENV === 'production' ? "standalone" : undefined,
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
