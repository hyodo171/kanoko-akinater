// =============================================
// 新規登録の Server Function
// =============================================

"use server";

import { redirect } from "next/navigation";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, USERNAME_PATTERN } from "@/lib/auth/authForm";
import type { AuthFormState } from "@/lib/auth/authForm";
import { hashPassword } from "@/lib/auth/password";
import { toSafeRedirectPath } from "@/lib/auth/redirectPath";
import { createSession } from "@/lib/auth/session";
import { createUser, findUserByUsername } from "@/lib/db/users";
import { getText } from "@/lib/formData";

// 新規登録する。成功したらログインした状態にして、ページを移動する。
export async function signup(previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const username = getText(formData, "username").trim();
  const password = getText(formData, "password");
  const passwordConfirm = getText(formData, "passwordConfirm");
  const nextPath = toSafeRedirectPath(getText(formData, "next"));

  // ---------- 入力のチェック（ブラウザから届いた値は信用しない） ----------

  if (!USERNAME_PATTERN.test(username)) {
    return { error: "ユーザー名は、半角英数字と _ で3〜20文字にしてください。", username: username };
  }
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    return {
      error: `パスワードは${MIN_PASSWORD_LENGTH}〜${MAX_PASSWORD_LENGTH}文字にしてください。`,
      username: username,
    };
  }
  if (password !== passwordConfirm) {
    return { error: "確認用のパスワードが一致しません。", username: username };
  }
  if (findUserByUsername(username) !== undefined) {
    return { error: "そのユーザー名はすでに使われています。", username: username };
  }

  // ---------- 保存 ----------

  const passwordHash = await hashPassword(password);
  let userId: number;
  try {
    userId = createUser(username, passwordHash);
  } catch (error) {
    // ほぼ同時に同じ名前で登録された場合など
    console.error(error);
    return { error: "登録できませんでした。別のユーザー名で試してください。", username: username };
  }

  // 登録したら、そのままログインした状態にする
  await createSession(userId);
  redirect(nextPath);
}
