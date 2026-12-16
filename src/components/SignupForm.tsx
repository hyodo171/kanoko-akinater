// =============================================
// 新規登録のフォーム
// =============================================

"use client";

import { useActionState } from "react";
import { signup } from "@/app/signup/actions";
import { initialAuthFormState, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth/authForm";
import { primaryButton } from "./buttonStyles";
import { errorMessage, fieldLabel, textInput } from "./formStyles";

type Props = {
  nextPath: string; // 登録したあとに移動するページ
};

export default function SignupForm({ nextPath }: Props) {
  const [state, formAction, isPending] = useActionState(signup, initialAuthFormState);

  return (
    <form action={formAction} className="mt-6 grid gap-4">
      <input type="hidden" name="next" value={nextPath} />

      <label className={fieldLabel}>
        ユーザー名（半角英数字と _ で3〜20文字。投稿に表示されます）
        <input
          name="username"
          defaultValue={state.username}
          autoComplete="username"
          required
          minLength={3}
          maxLength={20}
          pattern="[a-zA-Z0-9_]+"
          className={textInput}
        />
      </label>

      <label className={fieldLabel}>
        パスワード（{MIN_PASSWORD_LENGTH}文字以上）
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={MAX_PASSWORD_LENGTH}
          className={textInput}
        />
      </label>

      <label className={fieldLabel}>
        パスワード（確認のため、もう一度）
        <input
          name="passwordConfirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={MAX_PASSWORD_LENGTH}
          className={textInput}
        />
      </label>

      {state.error !== "" && (
        <p role="alert" className={errorMessage}>
          {state.error}
        </p>
      )}

      <button type="submit" disabled={isPending} className={primaryButton}>
        {isPending ? "登録中…" : "登録する"}
      </button>
    </form>
  );
}
