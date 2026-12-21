// =============================================
// 診断の全体の流れ（結果ページで使う）
//
//  1. 選んだ選択肢から、好み（重みと予算）を作る（ルール）
//  2. 文章から重みを読み取る（AI の役割③）
//  3. 最後の自由入力から、ハッシュタグを取り出す（ルール）。みんなの投稿の本文からも探す
//  4. 1〜3 と、季節（今の月）・行ったことある場所の除外をまとめて、ルールで順位を計算する
//  5. AI に上位の候補を並べ替えてもらう（AI の役割②）
//  6. ハッシュタグで見つかった観光地が提案に入っていなければ、入れる
//
// このファイルはデータベースを直接読まない。投稿や「行ったことある」の一覧は、呼び出す側（ページ）が渡す。
//  AI が使えなかったときは、ルールの結果をそのまま使う。
// =============================================

import { extractWeightsByAI } from "./ai/extractWeights";
import { recommendSpotsByAI } from "./ai/recommendSpots";
import { extractHashtags, findPostPlaceMatches, summarizeHashtags } from "./hashtags";
import { includeHashtagSpots } from "./hashtagPriority";
import type { HashtagSummary, PlacePostForSearch, PostPlaceMatch } from "./hashtags";
import type { AnsweredQuestion } from "./questions";
import { addWeights, calcAnswerPreferences, joinUserTexts, recommendByRule } from "./recommend";
import type { Preferences, RankedSpot, RuleContext } from "./recommend";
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
  month: number | null; // 季節を考えた月（1〜12）。考えなかったときは null
  excludedCount: number; // 「行ったことある」で候補から外した観光地の数（外さなかったら 0）
  postPlaceMatches: PostPlaceMatch[]; // ハッシュタグが見つかった「アプリにない場所」の投稿
};

// 診断の条件（呼び出す側がデータベースなどから集めて渡す）
export type DiagnosisOptions = {
  month: number | null; // 季節を考える月（1〜12）
  excludedSpotIds: string[]; // 候補から外す観光地（行ったことある場所を外さないなら空の配列）
  spotPosts: { spotId: string; body: string }[]; // 観光地への口コミ（ハッシュタグ検索に使う）
  placePosts: PlacePostForSearch[]; // アプリにない場所の投稿（ハッシュタグ検索に使う）
};

// 条件を何も付けないとき
const NO_OPTIONS: DiagnosisOptions = { month: null, excludedSpotIds: [], spotPosts: [], placePosts: [] };

// 観光地の id ごとに、口コミの本文をまとめる
function groupPostTexts(spotPosts: { spotId: string; body: string }[]): Map<string, string[]> {
  const textsBySpot = new Map<string, string[]>();
  for (const post of spotPosts) {
    const texts = textsBySpot.get(post.spotId) ?? [];
    texts.push(post.body);
    textsBySpot.set(post.spotId, texts);
  }
  return textsBySpot;
}

export async function runDiagnosis(
  history: AnsweredQuestion[],
  detailText: string,
  options: DiagnosisOptions = NO_OPTIONS,
): Promise<DiagnosisResult> {
  // 1. 選んだ選択肢から好みを作る
  const answerPreferences = calcAnswerPreferences(history);

  // 2. 文章から重みを読み取る（文章が1つも書かれていなければ AI は呼ばない）
  let textWeights: TagWeights | null = null;
  if (joinUserTexts(history, detailText) !== "") {
    textWeights = await extractWeightsByAI(history, detailText);
  }

  // 3. 最後の自由入力からハッシュタグを取り出し、100か所全部から探しておく（結果ページで見せる）
  const hashtags = extractHashtags(detailText);
  const postTextsBySpot = groupPostTexts(options.spotPosts);
  const hashtagSummaries = summarizeHashtags(hashtags, spots, postTextsBySpot);
  const postPlaceMatches = findPostPlaceMatches(hashtags, options.placePosts);

  // 4. 好みをまとめて、ルールで順位を計算する
  const preferences: Preferences = {
    weights: addWeights(answerPreferences.weights, textWeights ?? {}),
    budget: answerPreferences.budget,
    hashtags,
  };
  const context: RuleContext = {
    month: options.month,
    excludedSpotIds: options.excludedSpotIds,
    postTextsBySpot,
  };
  let ruleResults = recommendByRule(preferences, context);
  let excludedCount = options.excludedSpotIds.length;

  // 外しすぎて、結果に出す数より少なくなったときは、外さずに計算し直す
  if (ruleResults.length < RESULT_COUNT) {
    ruleResults = recommendByRule(preferences, { ...context, excludedSpotIds: [] });
    excludedCount = 0;
  }

  // 結果に共通で入れる情報
  const common = { textWeights, hashtagSummaries, month: options.month, excludedCount, postPlaceMatches };

  // 5. AI に上位の候補を並べ替えてもらう
  const aiResults = await recommendSpotsByAI(history, detailText, preferences, ruleResults, RESULT_COUNT, options.month);

  // 6. ハッシュタグで見つかった観光地が入っていなければ、入れる（AI が選ばなかったときも）
  if (aiResults !== null) {
    const results = includeHashtagSpots(aiResults, ruleResults, hashtags);
    return { results, isAIRecommendation: true, ...common };
  }

  // AI が使えなかったときは、ルールの上位を使う
  const results = includeHashtagSpots(ruleResults.slice(0, RESULT_COUNT), ruleResults, hashtags);
  return { results, isAIRecommendation: false, ...common };
}
