// =============================================
// 診断の全体の流れ（結果ページで使う）
//
//  1. 選んだ選択肢から、好み（重みと予算）を作る（ルール）
//  2. 文章から重みを読み取る（AI の役割③）
//  3. 1 と 2 を足して、ルールで順位を計算する
//  4. AI に上位の候補を並べ替えてもらう（AI の役割②）
//  AI が使えなかったときは、ルールの結果をそのまま使う。
// =============================================

import { extractWeightsByAI } from "./ai/extractWeights";
import { recommendSpotsByAI } from "./ai/recommendSpots";
import type { AnsweredQuestion } from "./questions";
import { addWeights, calcAnswerPreferences, joinUserTexts, recommendByRule } from "./recommend";
import type { Preferences, RankedSpot } from "./recommend";
import type { TagWeights } from "./tags";

// 結果に表示する観光地の数
const RESULT_COUNT = 5;

// 診断結果の形
export type DiagnosisResult = {
  results: RankedSpot[]; // おすすめの観光地（合う順）
  textWeights: TagWeights | null; // 文章から読み取った重み（読み取らなかったときは null）
  isAIRecommendation: boolean; // AI が並べ替えた結果かどうか
};

export async function runDiagnosis(history: AnsweredQuestion[], detailText: string): Promise<DiagnosisResult> {
  // 1. 選んだ選択肢から好みを作る
  const answerPreferences = calcAnswerPreferences(history);

  // 2. 文章から重みを読み取る（文章が1つも書かれていなければ AI は呼ばない）
  let textWeights: TagWeights | null = null;
  if (joinUserTexts(history, detailText) !== "") {
    textWeights = await extractWeightsByAI(history, detailText);
  }

  // 3. 重みを足して、ルールで順位を計算する
  const preferences: Preferences = {
    weights: addWeights(answerPreferences.weights, textWeights ?? {}),
    budget: answerPreferences.budget,
  };
  const ruleResults = recommendByRule(preferences);

  // 4. AI に上位の候補を並べ替えてもらう
  const aiResults = await recommendSpotsByAI(history, detailText, preferences, ruleResults, RESULT_COUNT);

  if (aiResults !== null) {
    return { results: aiResults, textWeights, isAIRecommendation: true };
  }

  // AI が使えなかったときは、ルールの上位をそのまま使う
  return { results: ruleResults.slice(0, RESULT_COUNT), textWeights, isAIRecommendation: false };
}
