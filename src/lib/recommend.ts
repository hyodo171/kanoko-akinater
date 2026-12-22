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
import { calcSeasonScore, getSeasonInfo, SEASON_BONUS } from "./seasons";
import type { SeasonInfo } from "./seasons";
import { spots } from "./spots";
import type { Spot } from "./spots";
import { tagList } from "./tags";
import type { TagWeights } from "./tags";

// 計算結果1件分の形
export type RankedSpot = {
  spot: Spot; // 観光地のデータ
  score: number; // 好みと合っている度合いの点数
  matchPercent: number; // マッチ度（0〜100）
  reason: string; // おすすめの理由（好みと観光地の特徴から、プログラムが作る）
  hashtagMatches: HashtagMatch[]; // この観光地で見つかったハッシュタグ（なければ空の配列）
  season: SeasonInfo; // 診断した月の、見ごろ・休みの情報
};

// 好み以外に、順位の計算で使う条件
export type RuleContext = {
  month: number | null; // 季節を考える月（1〜12）。考えないなら null
  excludedSpotIds: string[]; // 候補から外す観光地（「行ったことある場所を外す」を選んだとき）
  postTextsBySpot: Map<string, string[]>; // 観光地の id ごとの「みんなの投稿」の本文（ハッシュタグ検索に使う）
};

// 条件を何も付けないとき（診断の途中で、次の質問を選ぶために計算するときなど）
export const EMPTY_RULE_CONTEXT: RuleContext = {
  month: null,
  excludedSpotIds: [],
  postTextsBySpot: new Map(),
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

// 有名さ（1〜3）が1つ上がるごとに足す点数。
// 観光地が約1000か所あり、好みの点数が同じくらいの場所がたくさん並ぶので、
// そのときに、よく知られた場所が少し上に来るようにする。
// 好みとは関係ない点数なので、一致度（%）には入れず、並び替えのときだけ使う。
const POPULARITY_BONUS = 0.5;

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
// seasonScore: 季節による点数（見ごろなら加点、休みなら減点）
function calcSpotScore(spot: Spot, preferences: Preferences, hashtagMatchCount: number, seasonScore: number): number {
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

  // 季節（見ごろなら加点、休みなら減点）
  score += seasonScore;

  return score;
}

// 好みから取れる最高点（マッチ度を % にするときに使う）
function calcMaxScore(preferences: Preferences, context: RuleContext): number {
  let max = 0;

  for (const tag of tagList) {
    max += Math.abs(preferences.weights[tag.key] ?? 0) * TAG_CENTER;
  }

  // ハッシュタグが全部見つかったときの加点も、最高点に入れておく
  max += preferences.hashtags.length * HASHTAG_BONUS;

  // 季節を考えるときは、見ごろの加点も最高点に入れておく
  if (context.month !== null) {
    max += SEASON_BONUS;
  }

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

// 並び替えに使う点数（好みの点数に、有名さの点数を足したもの）
function calcSortScore(result: RankedSpot): number {
  return result.score + result.spot.popularity * POPULARITY_BONUS;
}

// すべての観光地の点数を計算し、点数の高い順に並べて返す
// context を渡さなければ、季節・除外・投稿の検索は使わない
export function recommendByRule(preferences: Preferences, context: RuleContext = EMPTY_RULE_CONTEXT): RankedSpot[] {
  const maxScore = calcMaxScore(preferences, context);
  const results: RankedSpot[] = [];

  for (const spot of spots) {
    // 外すように言われた観光地は、計算しない
    if (context.excludedSpotIds.includes(spot.id)) {
      continue;
    }

    const postTexts = context.postTextsBySpot.get(spot.id) ?? [];
    const hashtagMatches = findHashtagMatches(spot, preferences.hashtags, postTexts);
    const season = getSeasonInfo(spot.id, context.month);
    const score = calcSpotScore(spot, preferences, hashtagMatches.length, calcSeasonScore(season));
    const matchPercent = toMatchPercent(score, maxScore);
    const reason = buildReason(spot, preferences);

    results.push({ spot, score, matchPercent, reason, hashtagMatches, season });
  }

  // 点数の高い順に並べ替える（点数が近いときは、有名な観光地を少し上にする）
  results.sort((a, b) => calcSortScore(b) - calcSortScore(a));

  return results;
}
