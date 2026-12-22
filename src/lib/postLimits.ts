// =============================================
// 投稿の入力の上限
// （投稿フォーム（ブラウザ）とチェック（サーバー）の両方で使うので、別のファイルにしている）
// =============================================

// 本文の最大の文字数
export const MAX_POST_BODY_LENGTH = 1000;

// 新しい場所の名前の最大の文字数
export const MAX_PLACE_NAME_LENGTH = 50;

// 新しい場所の市区町村の最大の文字数
export const MAX_PLACE_AREA_LENGTH = 30;

// 画像の最大の大きさ（5MB）
export const MAX_IMAGE_MEGABYTES = 5;
export const MAX_IMAGE_BYTES = MAX_IMAGE_MEGABYTES * 1024 * 1024;
