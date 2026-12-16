// =============================================
// ログインしたあとに戻るページ（?next=...）を、安全なものだけに絞る
//
// 「/login?next=https://悪いサイト」のような URL を作られて、
// ログインしたとたんに別のサイトへ飛ばされる（オープンリダイレクト）のを防ぐ。
// このサイトの中のページ（「/」で始まる道）だけを許す。
// =============================================

const MAX_PATH_LENGTH = 4000;

export function toSafeRedirectPath(value: unknown): string {
  if (typeof value !== "string" || value.length > MAX_PATH_LENGTH) {
    return "/";
  }
  // 「/」で始まらないもの（https://... など）はだめ
  if (!value.startsWith("/")) {
    return "/";
  }
  // 「//悪いサイト」や「/\悪いサイト」は、ブラウザが別のサイトとして読むことがあるのでだめ
  if (value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  return value;
}
