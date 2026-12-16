// =============================================
// 今ログインしているユーザーを調べる
//
// ページや Server Function でデータを読み書きする前には、必ずここの関数でユーザーを確かめる。
// （proxy.ts でもログインを確かめているが、それは「入口での簡単なチェック」。
//   Next.js のガイドでも、データを扱う所の近くで改めて確かめるよう勧めている）
// =============================================

import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { findUserById } from "@/lib/db/users";
import type { User } from "@/lib/db/users";
import { readSessionToken, SESSION_COOKIE_NAME } from "./jwt";

// ログインしているユーザーを返す。ログインしていなければ null を返す。
//
// cache で包むと、1回の画面づくりの中で何度呼んでも、実際の処理は1回だけになる
// （ヘッダーとページの両方で呼んでも、データベースを2回読まない）。
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  const userId = await readSessionToken(token);
  if (userId === null) {
    return null;
  }

  // JWT が正しくても、ユーザーが消されているかもしれないので、データベースでも確かめる
  const user = findUserById(userId);
  if (user === undefined) {
    return null;
  }
  return user;
});

// ログインしているユーザーを返す。ログインしていなければ、ログインページへ移動する。
// （ページの中で使う。redirect は、その場で処理を止めてページを移動する関数）
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (user === null) {
    redirect("/login");
  }
  return user;
}
