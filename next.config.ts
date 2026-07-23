import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone build for Docker deployment
  output: "standalone",
  
  // Backend API URL for server-side fetch (Python FastAPI)
  env: {
    BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000",
  },
  
  // Webpack config for CesiumJS compatibility
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // CesiumJS uses Node.js built-ins that don't exist in the browser
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default nextConfig;
