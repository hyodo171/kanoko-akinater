// =============================================
// ページを開く前に、ログインしているかを確かめる（Proxy）
//
// Next.js 16 では、src/proxy.ts に書いた関数が、ページを表示する前に毎回動く。
// （前の版では middleware.ts という名前だった）
//
// ここでは cookie の JWT を確かめるだけの「入口での簡単なチェック」をする。
// すべてのアクセスで動くので、データベースは読まない（遅くなるため）。
// データを読み書きする所では、lib/auth/currentUser.ts の関数で改めて確かめる。
// =============================================

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/jwt";

// ホスト名（例: akinator.example.com や localhost:3000）として使ってよい文字だけでできているか
const HOST_PATTERN = /^[a-zA-Z0-9.\-:[\]]+$/;

// 利用者のブラウザが開いているサイトの住所（例: "https://akinator.example.com"）を調べる。
//
// request.nextUrl をそのまま使うと、移動先が「http://localhost:3000」のような
// サーバーの PC から見た住所になり、Cloudflare 経由で開いている人は移動できない。
// そこで、ブラウザが送ってきた Host（Cloudflare が中継のときに付ける X-Forwarded-Host があればそちら）と、
// https かどうか（X-Forwarded-Proto）から、住所を組み立てる。
function getBrowserOrigin(request: NextRequest): string {
  // 「a, b」のように複数入っていることがあるので、最初の1つを使う
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
  let host = forwardedHost ?? request.headers.get("host") ?? "";
  if (!HOST_PATTERN.test(host)) {
    host = request.nextUrl.host; // おかしな値なら、サーバーから見た住所を使う
  }

  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  let protocol = request.nextUrl.protocol.replace(":", "");
  if (forwardedProto === "https" || forwardedProto === "http") {
    protocol = forwardedProto;
  }

  return `${protocol}://${host}`;
}

// ページを移動させる返事（307）を作る
function redirectTo(request: NextRequest, pathWithQuery: string): NextResponse {
  return NextResponse.redirect(new URL(pathWithQuery, getBrowserOrigin(request)));
}

// ログインしていなくても開けるページ
const PUBLIC_PATHS = ["/", "/login", "/signup"];

// ログインしている人には必要ないページ（開いたらトップへ移す）
const GUEST_ONLY_PATHS = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const userId = await readSessionToken(token);
  const isLoggedIn = userId !== null;

  // ログインしている人が、ログインページや新規登録ページを開いたとき → トップへ
  if (isLoggedIn && GUEST_ONLY_PATHS.includes(path)) {
    return redirectTo(request, "/");
  }

  // ログインしていない人が、ログインが必要なページを開いたとき → ログインページへ
  // 開こうとしていたページを ?next= に入れておき、ログインしたあとに戻れるようにする
  if (!isLoggedIn && !PUBLIC_PATHS.includes(path)) {
    const query = new URLSearchParams({ next: path + request.nextUrl.search });
    return redirectTo(request, `/login?${query.toString()}`);
  }

  return NextResponse.next();
}

// proxy を動かす場所の指定。
// Next.js が配る JS や CSS のファイル（_next/static など）とアイコンでは動かさない。
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
