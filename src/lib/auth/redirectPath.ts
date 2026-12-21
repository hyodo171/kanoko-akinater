// =============================================
// ログインしたあとに戻るページ（?next=...）を、安全なものだけに絞る
//
// 「/login?next=https://悪いサイト」のような URL を作られて、
// ログインしたとたんに別のサイトへ飛ばされる（オープンリダイレクト）のを防ぐ。
// このサイトの中のページ（「/」で始まる道）だけを許す。
// =============================================

const MAX_PATH_LENGTH = 4000;

// 確かめるときだけに使う、仮のサイトの住所（.invalid は、実在しないことが決まっている名前）
const CHECK_ORIGIN = "http://check.invalid";

export function toSafeRedirectPath(value: unknown): string {
  if (typeof value !== "string" || value.length > MAX_PATH_LENGTH) {
    return "/";
  }
  // 「/」で始まらないもの（https://... など）はだめ
  if (!value.startsWith("/")) {
    return "/";
  }

  // ブラウザと同じやり方で URL として読んでみて、仮のサイトの中のままかを確かめる。
  // 「//悪いサイト」「/\悪いサイト」に加えて、「/(タブ)/悪いサイト」のように
  // ブラウザが見えない文字を消すと「//悪いサイト」になるものも、ここで見つけられる。
  let parsed: URL;
  try {
    parsed = new URL(value, CHECK_ORIGIN);
  } catch {
    return "/";
  }
  if (parsed.origin !== CHECK_ORIGIN) {
    return "/";
  }

  // 読み直した形（見えない文字などが取り除かれた形）を返す
  return parsed.pathname + parsed.search + parsed.hash;
}
