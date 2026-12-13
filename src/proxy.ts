// =============================================
// ページを開く前に、合言葉を確かめる（Proxy）
//
// Next.js 16 では、src/proxy.ts に書いた関数が、ページを表示する前に毎回動く。
// （前の版では middleware.ts という名前だった）
// 合言葉が正しければそのまま通し、違えば「合言葉を入れてください」と返す。
// =============================================

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAuthorized } from "@/lib/siteAuth";

export function proxy(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  // 合言葉が正しければ、そのまま先へ進める
  if (isAuthorized(authorization)) {
    return NextResponse.next();
  }

  // 違えば 401（認証が必要）を返す。
  // WWW-Authenticate を付けると、ブラウザがユーザー名とパスワードを聞く窓を出してくれる。
  return new Response("合言葉が必要です。", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="kanko-akinator", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

// proxy を動かす場所の指定。
// Next.js が配る JS や CSS のファイル（_next/static など）とアイコンは、合言葉なしで通す。
// それ以外のページ（/、/diagnosis、/result など）は、すべて合言葉を確かめる。
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
