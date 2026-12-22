// =============================================
// 観光地データを読み込んで、使いやすい形にする
//
//  - src/data/spots.json（代表的な100か所）と、その説明文の descriptions.json
//  - src/data/moreSpots.json（あとから増やした900か所。説明文も一緒に入っている）
//  - src/data/osmSpots.json（さらに増やした1000か所。形は moreSpots.json と同じ）
//    地図データ OpenStreetMap をもとにしていて、使うときの決まり（ライセンス）が違うので、ファイルを分けている
// =============================================

// ブラウザで動く部品から読み込むと、build がエラーになって教えてくれる
// （全部の観光地のデータがブラウザに送られて、ページが重くなるのを防ぐ）
import "server-only";
import { z } from "zod";
import descriptionsJson from "@/data/descriptions.json";
import moreSpotsJson from "@/data/moreSpots.json";
import osmSpotsJson from "@/data/osmSpots.json";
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
  description: string; // 長い説明文
  popularity: number; // どのくらい有名か（1: 知る人ぞ知る 〜 3: 代表的）。好みの点数が近いときに使う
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

// ---------- データの検査表 ----------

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

// moreSpots.json と osmSpots.json の1か所分は、spots.json の項目に、説明文と有名さを足した形
const MoreSpotSchema = RawSpotSchema.extend({
  description: z.string(),
  popularity: z.number().int().min(1).max(3),
});

// descriptions.json は { "観光地のid": "説明文", ... } という形
const DescriptionsSchema = z.record(z.string(), z.string());

// ---------- データ ----------

// spots.json の100か所は、どれも代表的な観光地なので、有名さは一番高くする
const FAMOUS = 3;

// 検査表でチェックしてから読み込む（形がおかしいと、ここでエラーになって教えてくれる）
const rawSpots = z.array(RawSpotSchema).parse(spotsJson);
const descriptions = DescriptionsSchema.parse(descriptionsJson);
const moreSpots = z.array(MoreSpotSchema).parse(moreSpotsJson);
const osmSpots = z.array(MoreSpotSchema).parse(osmSpotsJson);

// 3つのファイルの観光地を、同じ形にそろえて1つの一覧にする
// （点数が同じときは一覧の順になるので、代表的な100か所を先に入れる）
export const spots: Spot[] = [];
for (const raw of rawSpots) {
  spots.push({
    ...raw, // raw の項目をすべてコピーして、足りない項目を下で追加する
    genreLabel: genreLabels[raw.genre] ?? raw.genre, // 対応表になければ英語のまま
    regionLabel: regionLabels[raw.region] ?? raw.region,
    description: descriptions[raw.id] ?? raw.summary, // 説明文がなければ短い紹介文を使う
    popularity: FAMOUS,
  });
}
for (const raw of [...moreSpots, ...osmSpots]) {
  spots.push({
    ...raw,
    genreLabel: genreLabels[raw.genre] ?? raw.genre,
    regionLabel: regionLabels[raw.region] ?? raw.region,
  });
}

// id から観光地をすぐ引ける表（約2000か所を、毎回はじめから順に探さなくて済むようにする）
const spotsById = new Map<string, Spot>();
for (const spot of spots) {
  // 同じ id が2つあると、投稿やスタンプが別の観光地のものになってしまうので、エラーにして教える
  if (spotsById.has(spot.id)) {
    throw new Error(`観光地データに同じ id が2つあります: ${spot.id}`);
  }
  spotsById.set(spot.id, spot);
}

// id から観光地を探す（見つからなければ undefined）
export function findSpot(spotId: string): Spot | undefined {
  return spotsById.get(spotId);
}
