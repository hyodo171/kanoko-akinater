// =============================================
// サイトの合言葉（Basic 認証）を確かめる
//
// Basic 認証は、ブラウザが最初から持っている「ユーザー名とパスワードを聞く窓」を使う仕組み。
// 一度入力すると、ブラウザはそのあとのアクセスに毎回、次の付け札（ヘッダー）を自動で付けてくれる。
//   Authorization: Basic （「ユーザー名:パスワード」を Base64 という形式に変えた文字）
//
// .env.local に書く設定:
//   SITE_PASSWORD=...   ← 合言葉。ユーザー名は何を入れてもよい
//
// このファイルは proxy.ts（ページを開く前）と actions.ts（Server Function）の両方から使う。
// =============================================

// node:crypto は、Node.js に最初から入っている暗号の道具
import { createHash, timingSafeEqual } from "node:crypto";

// 2つの文字が同じかを、かかる時間が変わらない方法で比べる。
//
// 普通の === は、違う文字が見つかった時点で比べるのをやめる。
// すると「答えが返ってくるまでの時間の差」から、合言葉を1文字ずつ当てられてしまうおそれがある。
// そこで、両方を SHA-256 で同じ長さ（32バイト）に変えてから、timingSafeEqual で最後まで比べる。
function isSameText(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

// Authorization ヘッダーから、パスワードの部分だけを取り出す。取り出せなければ null を返す。
function readPassword(authorization: string | null): string | null {
  // ヘッダーが付いていない（まだ合言葉を入力していない）
  if (authorization === null) {
    return null;
  }

  // 「Basic 」で始まっていなければ、Basic 認証の形ではない
  const prefix = "Basic ";
  if (!authorization.startsWith(prefix)) {
    return null;
  }

  // Base64 の部分を元の文字「ユーザー名:パスワード」に戻す
  const encoded = authorization.slice(prefix.length);
  const decoded = Buffer.from(encoded, "base64").toString("utf8");

  // 最初の「:」より後ろがパスワード
  const colonIndex = decoded.indexOf(":");
  if (colonIndex === -1) {
    return null;
  }
  return decoded.slice(colonIndex + 1);
}

// 合言葉が正しいかを返す。正しければ true。
export function isAuthorized(authorization: string | null): boolean {
  const sitePassword = process.env.SITE_PASSWORD ?? "";

  // 合言葉が設定されていないとき
  if (sitePassword === "") {
    // 開発中（npm run dev）は、そのまま通す。
    // 本番（npm start）は、誰も通さない。設定し忘れたまま公開してしまうのを防ぐため。
    if (process.env.NODE_ENV === "production") {
      return false;
    }
    return true;
  }

  const password = readPassword(authorization);
  if (password === null) {
    return false;
  }
  return isSameText(password, sitePassword);
}
