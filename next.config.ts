import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    serverActions: {
      // Server Function に送れるデータの大きさの上限（最初は 1MB）。
      // 投稿の写真（5MBまで）と本文を一緒に送るので、少し余裕を持たせて 6MB にする。
      bodySizeLimit: "6mb",
    },
  },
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
