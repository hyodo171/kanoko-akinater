import type { NextConfig } from "next";

// 開発用サーバー（npm run dev）を、localhost 以外のアドレスから開いてもよい相手の一覧。
// Next.js は安全のため、開発用サーバーへの localhost 以外からの接続（画面の自動更新の通信など）を断る。
// 断られると、ページの見た目は出ても、ボタンが動かない（ログインもできない）状態になる。
// そこで、同じ Wi-Fi の中のアドレス（192.168.x.x など）を許可する。
// Cloudflare などのアドレスで開発用サーバーを使うときは、.env.local に
//   DEV_ALLOWED_ORIGINS=xxx.example.com,yyy.example.com
// のように、カンマ区切りで書き足す（https:// とポート番号は書かない）。
// ※ 本番（npm run build → npm start）では、この設定は使われない。
const LAN_ORIGINS = ["192.168.*.*", "10.*.*.*", "172.*.*.*"];

function getAllowedDevOrigins(): string[] {
  const origins = [...LAN_ORIGINS];
  const extra = process.env.DEV_ALLOWED_ORIGINS ?? "";
  for (const origin of extra.split(",")) {
    const trimmed = origin.trim();
    if (trimmed !== "") {
      origins.push(trimmed);
    }
  }
  return origins;
}

const nextConfig: NextConfig = {
  allowedDevOrigins: getAllowedDevOrigins(),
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
