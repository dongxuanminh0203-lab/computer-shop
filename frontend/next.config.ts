import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    experimental: {
        agentFeedback: true,
    },

    // Tắt Cache Components để frontend
    // có thể gọi API Backend bình thường
    cacheComponents: false,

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