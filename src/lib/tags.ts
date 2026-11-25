// =============================================
// 観光地の「特徴（タグ）」の一覧
//
// 観光地データ（spots.json）の tags と、質問データ（questions.json）の
// tag / effect は、ここにある名前で結びついている。
// =============================================

import { z } from "zod";

// 特徴の名前の検査表。この12個以外の名前はエラーにする。
export const TagKeySchema = z.enum([
  "history",
  "nature",
  "sea",
  "food",
  "active",
  "relax",
  "indoor",
  "family",
  "art",
  "animal",
  "flower",
  "night",
]);

// 特徴の名前の型。検査表から自動で作る
// （"history" | "nature" | ... と12個並べて書いたのと同じ意味になる）
export type TagKey = z.infer<typeof TagKeySchema>;

// 特徴ごとの数値の検査表。書いていない特徴があってもいい
// 例: { relax: 1, history: 1 }
export const TagWeightsSchema = z.partialRecord(TagKeySchema, z.number());

// 特徴ごとの「好みの重み」の型（書いていない特徴は 0 として扱う）
// 例: { onsen: 2, sea: -1 } → 温泉が好き、海は少し避けたい
export type TagWeights = z.infer<typeof TagWeightsSchema>;

// 特徴の一覧と日本語名（AI への説明や、結果画面の表示に使う）
export const tagList: { key: TagKey; label: string }[] = [
  { key: "history", label: "歴史" },
  { key: "nature", label: "自然" },
  { key: "sea", label: "海" },
  { key: "food", label: "グルメ" },
  { key: "active", label: "アクティブ" },
  { key: "relax", label: "のんびり" },
  { key: "indoor", label: "屋内" },
  { key: "family", label: "家族向け" },
  { key: "art", label: "アート" },
  { key: "animal", label: "動物" },
  { key: "flower", label: "花" },
  { key: "night", label: "夜景" },
];

// 特徴の名前から日本語名を探す
export function getTagLabel(key: TagKey): string {
  const found = tagList.find((tag) => tag.key === key);
  return found?.label ?? key;
}
