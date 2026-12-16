// =============================================
// ログイン・新規登録のフォームで使う「状態」の形と、入力のルール
//
// 状態（AuthFormState）は、Server Function が返して、フォームの画面が表示に使う。
// （このファイルはブラウザ側のフォームからも import するので、"server-only" は付けない）
// =============================================

// フォームの状態の形
export type AuthFormState = {
  error: string; // エラーの文（なければ ""）
  username: string; // 入力されていたユーザー名（エラーのとき、入力し直さなくてすむように返す）
};

// 最初の状態
export const initialAuthFormState: AuthFormState = {
  error: "",
  username: "",
};

// ユーザー名のルール：半角英数字と _ で3〜20文字
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

// パスワードの長さ
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 100;
