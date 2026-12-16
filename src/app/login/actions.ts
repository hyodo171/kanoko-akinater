// =============================================
// ログイン・ログアウトの Server Function
// =============================================

"use server";

import { redirect } from "next/navigation";
import type { AuthFormState } from "@/lib/auth/authForm";
import { verifyPassword } from "@/lib/auth/password";
import { toSafeRedirectPath } from "@/lib/auth/redirectPath";
import { createSession, deleteSession } from "@/lib/auth/session";
import { findUserByUsername } from "@/lib/db/users";
import { getText } from "@/lib/formData";

// ログインする。
// useActionState から呼ぶので、1つ目に「前の状態」、2つ目にフォームの値が届く。
// 失敗したら新しい状態（エラーの文）を返し、成功したらページを移動する。
export async function login(previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const username = getText(formData, "username").trim();
  const password = getText(formData, "password");
  const nextPath = toSafeRedirectPath(getText(formData, "next"));

  if (username === "" || password === "") {
    return { error: "ユーザー名とパスワードを入力してください。", username: username };
  }

  // ユーザーを探して、パスワードを照らし合わせる
  const user = findUserByUsername(username);
  let storedHash: string | null = null;
  if (user !== undefined) {
    storedHash = user.passwordHash;
  }
  const isCorrect = await verifyPassword(password, storedHash);

  // 「ユーザー名が違う」か「パスワードが違う」かは、わざと分けて伝えない
  // （分けると、登録されているユーザー名を調べられてしまうため）
  if (user === undefined || !isCorrect) {
    return { error: "ユーザー名かパスワードが違います。", username: username };
  }

  await createSession(user.id);

  // redirect は「ここで処理を止めてページを移動する」関数。try の中では使わないこと
  redirect(nextPath);
}

// ログアウトする
export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
