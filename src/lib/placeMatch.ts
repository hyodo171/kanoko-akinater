// =============================================
// 投稿で書かれた「場所の名前」が、アプリの観光地（spots.json）のどれかを、名前で探す
//
// 名前だけで決まらないときは、AI に聞く（src/lib/ai/matchPlace.ts）。
// ここは AI を使わない「名前の比べ方」だけを書いている。
// =============================================

import { spots } from "@/lib/spots";
import type { Spot } from "@/lib/spots";

// 部分一致で候補にする、最も短い名前の長さ（1文字だと「湖」などで何でも当たってしまう）
const MIN_PARTIAL_LENGTH = 2;

// 候補として出す最大の数
export const MAX_PLACE_CHOICES = 8;

// 画面に出す観光地の情報（ブラウザに送るので、必要な分だけにする）
export type SpotChoice = {
  id: string;
  name: string;
  area: string;
};

// 場所を確かめた結果
//   spot    … この観光地のこと（reason は、どうやって決めたか）
//   choices … 候補がいくつかあって決められない（利用者に選んでもらう）
//   new     … アプリにない新しい場所
export type PlaceCheck =
  | { kind: "spot"; spot: SpotChoice; reason: "name" | "partial" | "ai" }
  | { kind: "choices"; spots: SpotChoice[] }
  | { kind: "new" };

// 名前で探した結果（AI に聞く前の段階）
export type NameMatch =
  | { kind: "exact"; spot: Spot } // 名前がそのまま一致した
  | { kind: "partial"; spots: Spot[] }; // 名前の一部が一致した（0件のこともある）

export function toSpotChoice(spot: Spot): SpotChoice {
  return { id: spot.id, name: spot.name, area: spot.area };
}

// 比べやすい形にそろえる
//   - NFKC: 全角の英数字を半角に、半角カナを全角に、などをそろえる
//   - 小文字にする、空白と記号を消す
//   - 「ノ」と「の」、「ヶ」「ケ」「ガ」と「が」のような、地名でよくある書き方の違いをそろえる
export function normalizePlaceName(text: string): string {
  let result = text.normalize("NFKC").toLowerCase();
  result = result.replace(/[\s・･()（）「」『』"'“”.,、。\-ー－〜~]/g, "");
  result = result.replace(/ノ/g, "の");
  result = result.replace(/[ヶケガ]/g, "が");
  return result;
}

// 観光地の名前の呼び方の一覧（そろえた形）
// 例: 「鎌倉大仏（高徳院）」→ 鎌倉大仏高徳院・鎌倉大仏・高徳院
//     「さがみ湖MORI MORI（旧 相模湖プレジャーフォレスト）」→ … ・さがみ湖morimori・相模湖プレジャーフォレスト
function getSpotNames(spot: Spot): string[] {
  const names: string[] = [normalizePlaceName(spot.name)];

  // （ ）の前の部分
  const parenStart = spot.name.indexOf("（");
  if (parenStart > 0) {
    names.push(normalizePlaceName(spot.name.slice(0, parenStart)));
  }

  // （ ）の中の部分（「旧」は消す）
  const insideMatch = spot.name.match(/（(.+?)）/);
  if (insideMatch !== null) {
    names.push(normalizePlaceName(insideMatch[1].replace(/^旧\s*/, "")));
  }

  // 空になったものは除く
  const result: string[] = [];
  for (const name of names) {
    if (name !== "" && !result.includes(name)) {
      result.push(name);
    }
  }
  return result;
}

// 書かれた名前で、観光地を探す
export function matchPlaceByName(placeName: string): NameMatch {
  const input = normalizePlaceName(placeName);
  if (input === "") {
    return { kind: "partial", spots: [] };
  }

  // 1. 名前（呼び方のどれか）がそのまま一致するもの
  for (const spot of spots) {
    if (getSpotNames(spot).includes(input)) {
      return { kind: "exact", spot: spot };
    }
  }

  // 2. 名前の一部が一致するもの（「中華街」→「横浜中華街」、「長谷寺 鎌倉」→「長谷寺」など）
  const partialSpots: Spot[] = [];
  for (const spot of spots) {
    for (const name of getSpotNames(spot)) {
      if (name.length < MIN_PARTIAL_LENGTH || input.length < MIN_PARTIAL_LENGTH) {
        continue;
      }
      if (name.includes(input) || input.includes(name)) {
        partialSpots.push(spot);
        break; // 同じ観光地を2回入れない
      }
    }
  }
  return { kind: "partial", spots: partialSpots };
}
