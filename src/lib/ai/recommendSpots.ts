// =============================================
// AI の役割②：ルールで絞った候補を、利用者に合う順に並べ替える
//
// 小さいモデルでも扱えるよう、AI の仕事は「候補の id を合う順に並べる」だけにしている。
// （候補を選ぶのはルール、理由の文章を作るのはプログラム）
// =============================================

import { z } from "zod";
import { findBestHashtagSpots } from "@/lib/hashtagPriority";
import type { AnsweredQuestion } from "@/lib/questions";
import type { Preferences, RankedSpot } from "@/lib/recommend";
import { askAI, describeBudget, describeHistory, describeSpots, describeWeights } from "./common";

// AI に見せる候補の数（ルールで計算した上位から取る）
const CANDIDATE_COUNT = 20;

const SYSTEM_PROMPT = `あなたは神奈川県の旅行プランナーです。
利用者の好みと、候補の観光地を見て、利用者に合う観光地を合う順に選んでください。
- 必ず候補の id から選ぶ
- 「好みの重み」はプラスほど好き、マイナスほど避けたいという意味
- 予算が決まっているときは、費用がそれを超える場所はなるべく避ける
- 利用者が書いた文章の細かい希望（例: あまり歩きたくない）も考える
- 「ハッシュタグが見つかった観光地」は、利用者がはっきり希望したものなので、なるべく上に置く
- 「今の季節」で見ごろの観光地は少し上に、休みの観光地はなるべく下に置く`;

// 候補のうち、今の月に見ごろ・休みの観光地を「- id: 見ごろ（アジサイ）」の形の行にする
function describeSeasons(candidates: RankedSpot[]): string {
  const lines: string[] = [];
  for (const candidate of candidates) {
    const parts: string[] = [];
    if (candidate.season.highlights.length > 0) {
      parts.push(`見ごろ（${candidate.season.highlights.join("・")}）`);
    }
    if (candidate.season.closedNote !== null) {
      parts.push(`休み（${candidate.season.closedNote}）`);
    }
    if (parts.length > 0) {
      lines.push(`- ${candidate.spot.id}: ${parts.join(" ")}`);
    }
  }

  if (lines.length === 0) {
    return "（なし）";
  }
  return lines.join("\n");
}

// 候補のうち、ハッシュタグが見つかった観光地を「- id: #アジサイ #大仏」の形の行にする
function describeHashtagMatches(candidates: RankedSpot[]): string {
  const lines: string[] = [];
  for (const candidate of candidates) {
    if (candidate.hashtagMatches.length === 0) {
      continue;
    }
    const tags = candidate.hashtagMatches.map((m) => `#${m.hashtag}`);
    lines.push(`- ${candidate.spot.id}: ${tags.join(" ")}`);
  }

  if (lines.length === 0) {
    return "（なし）";
  }
  return lines.join("\n");
}

// AI に並べ替えてもらう。AI が使えなかったときは null を返す。
// ruleResults: ルールで計算した結果（点数の高い順）
export async function recommendSpotsByAI(
  history: AnsweredQuestion[],
  detailText: string,
  preferences: Preferences,
  ruleResults: RankedSpot[],
  count: number,
  month: number | null, // 季節を考える月（考えないなら null）
): Promise<RankedSpot[] | null> {
  // ルールの上位を候補にする
  const candidates = ruleResults.slice(0, CANDIDATE_COUNT);

  // ハッシュタグで見つかった観光地は、上位に入っていなくても候補に足す
  // （足さないと、AI はその観光地を知らないので、選びようがない）
  for (const hashtagSpot of findBestHashtagSpots(ruleResults, preferences.hashtags)) {
    const isAlreadyIn = candidates.some((r) => r.spot.id === hashtagSpot.spot.id);
    if (!isAlreadyIn) {
      candidates.push(hashtagSpot);
    }
  }

  const candidateIds = candidates.map((r) => r.spot.id);

  // AI に返してほしい答えの形：候補の id を count 個、合う順に並べた配列
  const ResponseSchema = z.object({
    spotIds: z.array(z.enum(candidateIds)).min(count).max(count),
  });

  const userMessage = `## 候補の観光地
${describeSpots(candidates.map((r) => r.spot))}

## 利用者の質問・回答・補足
${describeHistory(history)}

## 最後の自由入力
${detailText.trim() === "" ? "（なし）" : detailText}

## ハッシュタグが見つかった観光地
${describeHashtagMatches(candidates)}

## 今の季節（${month === null ? "考えない" : `${month}月`}）に見ごろ・休みの観光地
${describeSeasons(candidates)}

## 好みの重み（回答と文章から計算したもの）
${describeWeights(preferences.weights)}

## 予算
${describeBudget(preferences.budget)}

合う順に ${count} か所の id を答えてください。`;

  // AI に聞く（失敗したら null が返ってくる）
  const answer = await askAI(SYSTEM_PROMPT, userMessage, ResponseSchema);
  if (answer === null) {
    return null;
  }

  // AI が並べた順に、ルールの計算結果（マッチ度や理由）を取り出す
  const results: RankedSpot[] = [];
  for (const spotId of answer.spotIds) {
    const found = candidates.find((r) => r.spot.id === spotId);
    const isDuplicate = results.some((r) => r.spot.id === spotId);
    if (found !== undefined && !isDuplicate) {
      results.push(found);
    }
  }

  // 同じ id が重なって足りなくなったときは、ルールの順位から補う
  for (const ruleResult of ruleResults) {
    if (results.length >= count) {
      break;
    }
    const isAlreadyIn = results.some((r) => r.spot.id === ruleResult.spot.id);
    if (!isAlreadyIn) {
      results.push(ruleResult);
    }
  }

  return results;
}
