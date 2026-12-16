// =============================================
// フォームから届いた値（FormData）を読む道具
//
// formData.get() は、文字（string）・ファイル（File）・なし（null）のどれかを返す。
// 毎回それを確かめるのは大変なので、「文字として読む」関数にまとめておく。
// =============================================

// 文字として読む（文字でなければ "" を返す）
export function getText(formData: FormData, name: string): string {
  const value = formData.get(name);
  if (typeof value === "string") {
    return value;
  }
  return "";
}

// 同じ名前で複数届く値（チェックボックスなど）を、文字の配列として読む
export function getTextList(formData: FormData, name: string): string[] {
  const texts: string[] = [];
  for (const value of formData.getAll(name)) {
    if (typeof value === "string") {
      texts.push(value);
    }
  }
  return texts;
}
