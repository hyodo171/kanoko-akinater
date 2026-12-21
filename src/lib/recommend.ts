// =============================================
// ルールに従って、おすすめの観光地を計算する
//
// AI を使わない計算方法。次の2つの場面で使う。
//  - AI が使えないとき（APIキーがない・通信エラーなど）の代わり
//  - AI に「参考の順位」として渡す
// =============================================

import { findHashtagMatches } from "./hashtags";
import type { HashtagMatch } from "./hashtags";
import { findChoice, findQuestion } from "./questions";
import type { AnsweredQuestion } from "./questions";
import { spots } from "./spots";
import type { Spot } from "./spots";
import { tagList } from "./tags";
import type { TagWeights } from "./tags";

// 計算結果1件分の形
export type RankedSpot = {
  spot: Spot; // 観光地のデータ
  score: number; // 点数（並び替えに使う）
  matchPercent: number; // マッチ度（0〜100）
  reason: string; // おすすめの理由（好みと観光地の特徴から、プログラムが作る）
  hashtagMatches: HashtagMatch[]; // この観光地で見つかったハッシュタグ（なければ空の配列）
};

// 回答から読み取った好み
export type Preferences = {
  weights: TagWeights; // 特徴ごとの好みの重み
  budget: number | null; // 予算（1〜3）。「特に決めていない」なら null
  hashtags: string[]; // 最後の自由入力に書かれたハッシュタグ（なければ空の配列）
};

// 特徴の強さ(0〜3)のちょうど真ん中。
// これより強い特徴なら「好き」で加点、弱い特徴なら「好き」で減点になる。
const TAG_CENTER = 1.5;

// 予算を1段階超えるごとに引く点数
const BUDGET_PENALTY = 2;

// ハッシュタグが1つ見つかるごとに足す点数。
// 大きすぎると、予算や他の回答を無視して1位になってしまうので、試しながら調整する。
const HASHTAG_BONUS = 3;

// ---------- 好みを作る ----------

// 選んだ選択肢から、特徴ごとの重みと予算を作る
// 例: 「ひとり」→ { relax: 1, history: 1 }、「海に行きたい？」に「はい」→ { sea: 2 }
export function calcAnswerPreferences(history: AnsweredQuestion[]): Preferences {
  let weights: TagWeights = {};
  let budget: number | null = null;

  for (const item of history) {
    const question = findQuestion(item.questionId);
    if (question === undefined) {
      continue; // 知らない質問は飛ばす
    }
    const choice = findChoice(question, item.answer);
    if (choice === undefined) {
      continue; // 知らない選択肢は飛ばす
    }

    weights = addWeights(weights, choice.effect);
    if (choice.budget !== null) {
      budget = choice.budget;
    }
  }

  // ハッシュタグは最後の自由入力にしか書けないので、ここでは空にしておく
  return { weights, budget, hashtags: [] };
}

// 2つの重みを、特徴ごとに足し合わせる
// 例: { sea: 2 } + { sea: 1, food: -1 } → { sea: 3, food: -1, その他: 0 }
export function addWeights(a: TagWeights, b: TagWeights): TagWeights {
  const result: TagWeights = {};

  for (const tag of tagList) {
    result[tag.key] = (a[tag.key] ?? 0) + (b[tag.key] ?? 0);
  }

  return result;
}

// 利用者が書いた文章（各質問の補足 + 最後の自由入力）を1つにまとめる
export function joinUserTexts(history: AnsweredQuestion[], detailText: string): string {
  const texts: string[] = [];

  for (const item of history) {
    if (item.note.trim() !== "") {
      texts.push(item.note);
    }
  }
  if (detailText.trim() !== "") {
    texts.push(detailText);
  }

  return texts.join("\n");
}

// ---------- 点数を計算する ----------

// 観光地1か所の点数を計算する
// hashtagMatchCount: この観光地で見つかったハッシュタグの数
function calcSpotScore(spot: Spot, preferences: Preferences, hashtagMatchCount: number): number {
  let score = 0;

  for (const tag of tagList) {
    const weight = preferences.weights[tag.key] ?? 0; // 好みの重み（例: 海が好き → 2）
    const strength = spot.tags[tag.key]; // 観光地の特徴の強さ（例: 江の島の海 → 3）

    score += weight * (strength - TAG_CENTER);
  }

  // 予算を超えている観光地は、超えた段階の数だけ減点する
  if (preferences.budget !== null && spot.budget > preferences.budget) {
    score -= (spot.budget - preferences.budget) * BUDGET_PENALTY;
  }

  // ハッシュタグが見つかった数だけ加点する
  score += hashtagMatchCount * HASHTAG_BONUS;

  return score;
}

// 好みから取れる最高点（マッチ度を % にするときに使う）
function calcMaxScore(preferences: Preferences): number {
  let max = 0;

  for (const tag of tagList) {
    max += Math.abs(preferences.weights[tag.key] ?? 0) * TAG_CENTER;
  }

  // ハッシュタグが全部見つかったときの加点も、最高点に入れておく
  max += preferences.hashtags.length * HASHTAG_BONUS;

  return max;
}

// 点数を 0〜100 のマッチ度に変換する
function toMatchPercent(score: number, maxScore: number): number {
  // 好みが何もないと最高点が 0 になり、割り算できないので 50% にする
  if (maxScore === 0) {
    return 50;
  }

  // 最低点 → 0%、0点 → 50%、最高点 → 100%
  const percent = Math.round(50 + (50 * score) / maxScore);

  // 念のため 0〜100 の範囲に収める
  return Math.max(0, Math.min(100, percent));
}

// ---------- おすすめの理由を作る ----------

// 理由に挙げる特徴の最大の数
const MAX_REASON_TAGS = 3;

// 好みと観光地の特徴から、おすすめの理由の文章を作る
// 例: 「海」「のんびり」が好きなあなたにぴったりの場所です。予算内で楽しめます。
export function buildReason(spot: Spot, preferences: Preferences): string {
  // 「好き（重みがプラス）」で、観光地でも「強い（2以上）」特徴を集める
  const matches: { label: string; point: number }[] = [];
  for (const tag of tagList) {
    const weight = preferences.weights[tag.key] ?? 0;
    const strength = spot.tags[tag.key];
    if (weight > 0 && strength >= 2) {
      matches.push({ label: tag.label, point: weight * strength });
    }
  }

  // 合っている度合いが大きい順に並べて、上から3つまで使う
  matches.sort((a, b) => b.point - a.point);
  const labels = matches.slice(0, MAX_REASON_TAGS).map((m) => `「${m.label}」`);

  let reason = "";
  if (labels.length > 0) {
    reason = `${labels.join("")}が好きなあなたにぴったりの場所です。`;
  } else {
    reason = `${spot.summary}。`;
  }

  if (preferences.budget !== null && spot.budget <= preferences.budget) {
    reason += "予算内で楽しめます。";
  }

  return reason;
}

// ---------- 順位を計算する ----------

// すべての観光地の点数を計算し、点数の高い順に並べて返す
export function recommendByRule(preferences: Preferences): RankedSpot[] {
  const maxScore = calcMaxScore(preferences);
  const results: RankedSpot[] = [];

  for (const spot of spots) {
    const hashtagMatches = findHashtagMatches(spot, preferences.hashtags);
    const score = calcSpotScore(spot, preferences, hashtagMatches.length);
    const matchPercent = toMatchPercent(score, maxScore);
    const reason = buildReason(spot, preferences);

    results.push({ spot, score, matchPercent, reason, hashtagMatches });
  }

  // 点数の高い順に並べ替える
  results.sort((a, b) => b.score - a.score);

  return results;
}
