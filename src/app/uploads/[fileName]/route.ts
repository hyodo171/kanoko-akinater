// =============================================
// 投稿の画像を配る（URL: /uploads/ファイル名）
//
// route.ts は、画面ではなくデータ（ここでは画像）を返す「Route Handler」。
// GET という名前の関数が、ブラウザがこの URL を開いたときに動く。
// =============================================

import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { readImage } from "@/lib/uploads";

export async function GET(request: NextRequest, context: RouteContext<"/uploads/[fileName]">) {
  // ログインしている人だけに見せる
  const user = await getCurrentUser();
  if (user === null) {
    return new Response("ログインが必要です。", { status: 401 });
  }

  // URL の [fileName] の部分（Next.js 16 では await が必要）
  const { fileName } = await context.params;

  const image = await readImage(fileName);
  if (image === null) {
    return new Response("画像が見つかりません。", { status: 404 });
  }

  return new Response(image.bytes, {
    headers: {
      "Content-Type": image.contentType,
      // private: このブラウザにだけ保存してよい（途中の共有キャッシュには保存させない）
      "Cache-Control": "private, max-age=86400",
      // 画像以外のものとして読まれないようにする
      "X-Content-Type-Options": "nosniff",
    },
  });
}
