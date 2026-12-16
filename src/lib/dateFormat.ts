// =============================================
// 日時を日本の時刻で表示する
// =============================================

// データベースの日時（UTC。例: "2026-12-16 05:30:00"）を、"2026/12/16 14:30" のような日本時間の文字にする
export function formatJapanTime(databaseTime: string): string {
  // "2026-12-16 05:30:00" → "2026-12-16T05:30:00Z"（Z は UTC という意味）にしてから読む
  const date = new Date(`${databaseTime.replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) {
    return databaseTime; // 読めなければそのまま出す
  }
  return date.toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
