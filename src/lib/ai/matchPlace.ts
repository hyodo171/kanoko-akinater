// =============================================
// 投稿の「場所の名前」が、アプリの観光地のどれかを決める
//
//   1. 名前がそのまま一致 → その観光地（AI は使わない）
//   2. 名前の一部が一致する観光地が1つだけ → その観光地（AI は使わない）
//   3. 名前の一部が一致する観光地がいくつもある（「箱根」「横浜」など）→ 候補から利用者に選んでもらう（AI は使わない）
//   4. どれにも一致しない → AI に、観光地の一覧から同じ場所を選んでもらう
//      - AI が選んだ → その観光地（AI の判断なので、投稿の前に利用者に確かめてもらう）
//      - AI が「ない」と答えた・AI が使えない → 新しい場所
//
// 小さいモデルは、別の場所でも近い観光地を無理に選びがち（例: 「鎌倉駅前のカフェ」→ 小町通り）。
// そのため、例を見せて "none" を答えやすくし、先に短い理由を書かせてから答えさせている。
// =============================================

import "server-only";
import { z } from "zod";
import { matchPlaceByName, MAX_PLACE_CHOICES, toSpotChoice } from "@/lib/placeMatch";
import type { PlaceCheck } from "@/lib/placeMatch";
import { findSpot, spots } from "@/lib/spots";
import { askAI } from "./common";

// AI が「一覧にない」と答えるときの値
const NONE = "none";

const SYSTEM_PROMPT = `あなたは神奈川県の観光地に詳しい案内係です。
利用者が投稿で書いた「場所の名前」が、観光地の一覧のどれと同じ場所かを判断します。

ルール:
- 同じ場所なら、その観光地の id を答える。別名・略称・ひらがなとカタカナの違い・書き間違いも同じ場所として扱う。
- その観光地の中や敷地にある施設（例: 江の島の中の神社、山下公園の中の氷川丸）は、その観光地として扱う。
- 一覧にない別の場所なら "${NONE}" と答える。名前が似ているだけの別の場所（例: 同じ地域の別のお寺）は "${NONE}"。
- 「箱根」「横浜」のような地域の名前だけで、どの観光地か決められないときは "${NONE}"。
- 観光地の近くにあるお店・駅・宿などは、別の場所なので "${NONE}"。
- 自信がないときは "${NONE}"。迷ったら "${NONE}" を選ぶ。

答え方: まず reason に、判断の理由を20文字くらいで書いてから、spotId を答える。

例:
- 「鎌倉の大仏」→ reason: 高徳院の大仏のこと / spotId: kotokuin
- 「江島神社」→ reason: 江の島の中にある神社 / spotId: enoshima
- 「鎌倉駅前のカフェ」→ reason: 一覧にない別のお店 / spotId: ${NONE}
- 「箱根」→ reason: 地域の名前で1つに決まらない / spotId: ${NONE}
- 「家の近くの公園」→ reason: 一覧にない場所 / spotId: ${NONE}`;

// 観光地の一覧を、AI に渡す短い文にする（id・名前・市区町村だけ）
function describeSpotNames(): string {
  const lines: string[] = [];
  for (const spot of spots) {
    lines.push(`- ${spot.id}: ${spot.name}（${spot.area}）`);
  }
  return lines.join("\n");
}

// AI に聞く。答えられなければ null、一覧にないなら NONE、あれば観光地の id を返す
async function askAiForSpot(placeName: string, placeArea: string): Promise<string | null> {
  // 答えは「観光地の id のどれか」か "none" だけにしぼる（小さいモデルでも、ない id を作らない）
  const spotIds = spots.map((spot) => spot.id);
  // reason を先に書かせると、小さいモデルでも考えてから答えるので、まちがいが減る
  const AnswerSchema = z.object({
    reason: z.string(),
    spotId: z.enum([...spotIds, NONE]),
  });

  let userMessage = `利用者が書いた場所: 「${placeName}」`;
  if (placeArea !== "") {
    userMessage += `（市区町村: ${placeArea}）`;
  }
  userMessage += `\n\n観光地の一覧（id: 名前（市区町村））:\n${describeSpotNames()}`;

  const answer = await askAI(SYSTEM_PROMPT, userMessage, AnswerSchema);
  if (answer === null) {
    return null;
  }
  return answer.spotId;
}

export async function matchPlace(placeName: string, placeArea: string): Promise<PlaceCheck> {
  const byName = matchPlaceByName(placeName);

  // 1. 名前がそのまま一致
  if (byName.kind === "exact") {
    return { kind: "spot", spot: toSpotChoice(byName.spot), reason: "name" };
  }

  // 2. 名前の一部が一致する観光地が1つだけ
  if (byName.spots.length === 1) {
    return { kind: "spot", spot: toSpotChoice(byName.spots[0]), reason: "partial" };
  }

  // 3. 名前の一部が一致する観光地がいくつもある → 利用者に選んでもらう
  if (byName.spots.length > 1) {
    const choices = byName.spots.slice(0, MAX_PLACE_CHOICES).map(toSpotChoice);
    return { kind: "choices", spots: choices };
  }

  // 4. AI に聞く
  const aiSpotId = await askAiForSpot(placeName, placeArea);
  if (aiSpotId !== null && aiSpotId !== NONE) {
    const spot = findSpot(aiSpotId);
    if (spot !== undefined) {
      return { kind: "spot", spot: toSpotChoice(spot), reason: "ai" };
    }
  }

  // AI が「ない」と答えた、または AI が使えなかった
  return { kind: "new" };
}
