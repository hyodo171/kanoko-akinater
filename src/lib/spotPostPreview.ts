// =============================================
// 結果ページに出す「その観光地へのみんなの投稿」の形
// （サーバーで作って、ブラウザで動く結果の画面に渡すので、ふつうの値だけにしている）
// =============================================

// 投稿1件分（結果ページに出す分だけ）
export type PostPreview = {
  id: number;
  username: string;
  titleName: string | null; // 名前の横に付ける称号（なければ null）
  body: string;
  createdAtLabel: string; // 投稿した日時（日本時間の文字。例: "2026/12/21 14:30"）
};

// 観光地1か所分
export type SpotPostPreview = {
  spotId: string;
  totalCount: number; // その観光地への投稿の数
  posts: PostPreview[]; // 新しい順に、最大で数件
};

// 結果ページで「行ったことある」を押したときに返す値
export type VisitResult = {
  visited: boolean; // 保存したあとの状態
  stampAdded: boolean; // 新しくスタンプが押されたか
  newTitleNames: string[]; // 新しく手に入れた称号の名前
};
