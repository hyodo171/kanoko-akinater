// =============================================
// 診断の全体の流れ（結果ページで使う）
//
//  1. 選んだ選択肢から、好み（重みと予算）を作る（ルール）
//  2. 文章から重みを読み取る（AI の役割③）
//  3. 最後の自由入力から、ハッシュタグを取り出す（ルール）
//  4. 1〜3 をまとめて、ルールで順位を計算する
//  5. AI に上位の候補を並べ替えてもらう（AI の役割②）
//  AI が使えなかったときは、ルールの結果をそのまま使う。
// =============================================

import { extractWeightsByAI } from "./ai/extractWeights";
import { recommendSpotsByAI } from "./ai/recommendSpots";
import { extractHashtags, summarizeHashtags } from "./hashtags";
import type { HashtagSummary } from "./hashtags";
import type { AnsweredQuestion } from "./questions";
import { addWeights, calcAnswerPreferences, joinUserTexts, recommendByRule } from "./recommend";
import type { Preferences, RankedSpot } from "./recommend";
import { spots } from "./spots";
import type { TagWeights } from "./tags";

// 結果に表示する観光地の数
const RESULT_COUNT = 5;

// 診断結果の形
export type DiagnosisResult = {
  results: RankedSpot[]; // おすすめの観光地（合う順）
  textWeights: TagWeights | null; // 文章から読み取った重み（読み取らなかったときは null）
  isAIRecommendation: boolean; // AI が並べ替えた結果かどうか
  hashtagSummaries: HashtagSummary[]; // ハッシュタグごとの検索結果（書かれていなければ空の配列）
};

export async function runDiagnosis(history: AnsweredQuestion[], detailText: string): Promise<DiagnosisResult> {
  // 1. 選んだ選択肢から好みを作る
  const answerPreferences = calcAnswerPreferences(history);

  // 2. 文章から重みを読み取る（文章が1つも書かれていなければ AI は呼ばない）
  let textWeights: TagWeights | null = null;
  if (joinUserTexts(history, detailText) !== "") {
    textWeights = await extractWeightsByAI(history, detailText);
  }

  // 3. 最後の自由入力からハッシュタグを取り出し、100か所全部から探しておく（結果ページで見せる）
  const hashtags = extractHashtags(detailText);
  const hashtagSummaries = summarizeHashtags(hashtags, spots);

  // 4. 好みをまとめて、ルールで順位を計算する
  const preferences: Preferences = {
    weights: addWeights(answerPreferences.weights, textWeights ?? {}),
    budget: answerPreferences.budget,
    hashtags,
  };
  const ruleResults = recommendByRule(preferences);

  // 5. AI に上位の候補を並べ替えてもらう
  const aiResults = await recommendSpotsByAI(history, detailText, preferences, ruleResults, RESULT_COUNT);

  if (aiResults !== null) {
    return { results: aiResults, textWeights, isAIRecommendation: true, hashtagSummaries };
  }

  // AI が使えなかったときは、ルールの上位をそのまま使う
  return { results: ruleResults.slice(0, RESULT_COUNT), textWeights, isAIRecommendation: false, hashtagSummaries };
}
