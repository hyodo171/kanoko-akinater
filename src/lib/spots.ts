// =============================================
// 観光地データ（src/data/spots.json と descriptions.json）を読み込んで、使いやすい形にする
// =============================================

import { z } from "zod";
import descriptionsJson from "@/data/descriptions.json";
import spotsJson from "@/data/spots.json";
import { TagKeySchema } from "./tags";
import type { TagKey } from "./tags";

// ---------- 型（データの形）の定義 ----------

// 観光地1か所分の形
export type Spot = {
  id: string; // 観光地を見分けるための名前（例: "tsurugaoka"）
  name: string; // 表示名（例: "鶴岡八幡宮"）
  genre: string; // ジャンル（例: "history"）
  genreLabel: string; // ジャンルの日本語名（例: "歴史"）
  area: string; // 市区町村（例: "鎌倉市"）
  region: string; // 地域（例: "kamakura"）
  regionLabel: string; // 地域の日本語名（例: "鎌倉"）
  lat: number; // 緯度（地図の縦の位置）
  lng: number; // 経度（地図の横の位置）
  budget: number; // 費用の目安（1: 安い 〜 3: 高い）
  tags: Record<TagKey, number>; // 特徴の強さ（0〜3）。12個の特徴が全部そろっている
  facts: string[]; // 豆知識
  summary: string; // 短い紹介文
  description: string; // 長い説明文（descriptions.json から）
};

// ---------- 日本語名の対応表 ----------

// { [名前: string]: string } は「どんな名前でも入れられて、値は文字」という形のオブジェクト
const genreLabels: { [genre: string]: string } = {
  history: "歴史",
  nature: "自然",
  sea: "海",
  gourmet: "グルメ",
  leisure: "レジャー",
  onsen: "温泉",
  museum: "ミュージアム",
  animal: "動物",
  flower: "花",
  city: "街",
};

const regionLabels: { [region: string]: string } = {
  kamakura: "鎌倉",
  hakone: "箱根",
  kenoh: "県央",
  shonan: "湘南",
  miura: "三浦半島",
  yokohama: "横浜",
  seisho: "西湘",
  kawasaki: "川崎",
};

// 費用の目安を「¥」の数で表す（例: 2 → "¥¥"）
export function getBudgetLabel(budget: number): string {
  return "¥".repeat(budget);
}

// ---------- spots.json / descriptions.json の検査表 ----------

const RawSpotSchema = z.object({
  id: z.string(),
  name: z.string(),
  genre: z.string(),
  area: z.string(),
  region: z.string(),
  lat: z.number(),
  lng: z.number(),
  budget: z.number(),
  tags: z.record(TagKeySchema, z.number()), // 12個の特徴が全部そろっていること
  facts: z.array(z.string()),
  summary: z.string(),
});

// descriptions.json は { "観光地のid": "説明文", ... } という形
const DescriptionsSchema = z.record(z.string(), z.string());

// ---------- データ ----------

// 検査表でチェックしてから読み込む（形がおかしいと、ここでエラーになって教えてくれる）
const rawSpots = z.array(RawSpotSchema).parse(spotsJson);
const descriptions = DescriptionsSchema.parse(descriptionsJson);

// このプログラムで使う形に変換する
export const spots: Spot[] = rawSpots.map((raw) => {
  return {
    ...raw, // raw の項目をすべてコピーして、足りない項目を下で追加する
    genreLabel: genreLabels[raw.genre] ?? raw.genre, // 対応表になければ英語のまま
    regionLabel: regionLabels[raw.region] ?? raw.region,
    description: descriptions[raw.id] ?? raw.summary, // 説明文がなければ短い紹介文を使う
  };
});

// id から観光地を探す（見つからなければ undefined）
export function findSpot(spotId: string): Spot | undefined {
  return spots.find((spot) => spot.id === spotId);
}
