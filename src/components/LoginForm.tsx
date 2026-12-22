// =============================================
// ログインのフォーム
//
// useActionState は、フォームを送ると Server Function を呼び、
// 返ってきた値（エラーの文など）を state として受け取れる React の道具。
// =============================================

"use client";

import { useActionState } from "react";
import { login } from "@/app/login/actions";
import { initialAuthFormState } from "@/lib/auth/authForm";
import { primaryButton } from "./buttonStyles";
import { errorMessage, fieldLabel, textInput } from "./formStyles";

type Props = {
  nextPath: string; // ログインしたあとに移動するページ
};

export default function LoginForm({ nextPath }: Props) {
  // state: 今の状態 / formAction: フォームに渡す関数 / isPending: 送信中かどうか
  const [state, formAction, isPending] = useActionState(login, initialAuthFormState);

  return (
    <form action={formAction} className="mt-6 grid gap-4">
      {/* 画面には出さないが、一緒に送る値 */}
      <input type="hidden" name="next" value={nextPath} />

      <label className={fieldLabel}>
        ユーザー名
        <input
          name="username"
          defaultValue={state.username}
          autoComplete="username"
          required
          className={textInput}
        />
      </label>

      <label className={fieldLabel}>
        パスワード
        <input name="password" type="password" autoComplete="current-password" required className={textInput} />
      </label>

      {state.error !== "" && (
        <p role="alert" className={errorMessage}>
          {state.error}
        </p>
      )}

      <button type="submit" disabled={isPending} className={primaryButton}>
        {isPending ? "確認中…" : "ログイン"}
      </button>
    </form>
  );
}
