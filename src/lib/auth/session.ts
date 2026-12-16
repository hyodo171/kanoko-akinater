// =============================================
// ログイン状態（JWT を入れた cookie）を作る・消す
//
// cookie は、ブラウザが覚えておいて、同じサイトへのアクセスのたびに自動で送ってくれる小さなデータ。
// =============================================

import "server-only";
import { cookies } from "next/headers";
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_DAYS } from "./jwt";

// cookie に Secure（https のときだけ送る）を付けるかどうか。
//   SESSION_COOKIE_SECURE=true / false と書けば、その設定に従う。
//   書いていなければ、本番（npm start）だけ付ける。
// Cloudflare 経由（https）や http://localhost では、Secure を付けたままで動く。
// 同じ Wi-Fi の別の PC から http://192.168.x.x:3000 のように開くときだけ、false にする必要がある。
function shouldUseSecureCookie(): boolean {
  const setting = process.env.SESSION_COOKIE_SECURE;
  if (setting === "true") {
    return true;
  }
  if (setting === "false") {
    return false;
  }
  return process.env.NODE_ENV === "production";
}

// ログインした状態にする（JWT を作って cookie に入れる）
export async function createSession(userId: number): Promise<void> {
  const token = await createSessionToken(userId);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  // Next.js 16 では cookies() に await が必要
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true, // ブラウザの JavaScript から読めないようにする（盗まれにくくする）
    secure: shouldUseSecureCookie(),
    sameSite: "lax", // ほかのサイトから勝手に送られにくくする
    expires: expiresAt, // この日時を過ぎたらブラウザが消す
    path: "/", // サイトのすべてのページで送る
  });
}

// ログアウトする（cookie を消す）
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
