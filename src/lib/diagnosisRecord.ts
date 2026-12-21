// =============================================
// 診断の結果を「保存する形」にする・保存した形から元に戻す
//
// 診断の結果（DiagnosisResult）には、観光地のデータ（説明文や豆知識など）がまるごと入っている。
// そのまま保存すると大きくなるうえ、観光地のデータを直したときに古い内容が残ってしまう。
// そこで、保存するときは観光地の id だけにしておき、見るときに spots.json から引き直す。
// 季節の情報も、保存した月から seasons.json で引き直す。
//
// あとから足した項目（month など）は .default() で「古い履歴になければこの値」を決めておく。
// こうすると、項目を足す前に保存した履歴も、そのまま読める。
// =============================================

import { z } from "zod";
import type { DiagnosisResult } from "./diagnose";
import type { RankedSpot } from "./recommend";
import { getSeasonInfo } from "./seasons";
import { findSpot } from "./spots";
import { TagWeightsSchema } from "./tags";

// 保存する形の検査表（読み込むときに、壊れたデータでないかを確かめるのに使う）
export const StoredResultSchema = z.object({
  results: z.array(
    z.object({
      spotId: z.string(),
      score: z.number(),
      matchPercent: z.number(),
      reason: z.string(),
      hashtagMatches: z.array(z.object({ hashtag: z.string(), evidence: z.string() })),
    }),
  ),
  textWeights: TagWeightsSchema.nullable(),
  isAIRecommendation: z.boolean(),
  hashtagSummaries: z.array(z.object({ hashtag: z.string(), spotNames: z.array(z.string()) })),
  month: z.number().int().min(1).max(12).nullable().default(null),
  excludedCount: z.number().int().default(0),
  postPlaceMatches: z
    .array(
      z.object({
        postId: z.number(),
        placeName: z.string(),
        placeArea: z.string().nullable(),
        hashtags: z.array(z.string()),
        evidence: z.string(),
      }),
    )
    .default([]),
});

// 保存する形の型（検査表から自動で作る）
export type StoredResult = z.infer<typeof StoredResultSchema>;

// 診断の結果 → 保存する形
export function toStoredResult(diagnosis: DiagnosisResult): StoredResult {
  const results: StoredResult["results"] = [];
  for (const result of diagnosis.results) {
    results.push({
      spotId: result.spot.id,
      score: result.score,
      matchPercent: result.matchPercent,
      reason: result.reason,
      hashtagMatches: result.hashtagMatches,
    });
  }

  return {
    results: results,
    textWeights: diagnosis.textWeights,
    isAIRecommendation: diagnosis.isAIRecommendation,
    hashtagSummaries: diagnosis.hashtagSummaries,
    month: diagnosis.month,
    excludedCount: diagnosis.excludedCount,
    postPlaceMatches: diagnosis.postPlaceMatches,
  };
}

// 保存する形 → 診断の結果。
// spots.json から消えた観光地は飛ばす。1か所も残らなければ null を返す。
export function fromStoredResult(stored: StoredResult): DiagnosisResult | null {
  const results: RankedSpot[] = [];
  for (const item of stored.results) {
    const spot = findSpot(item.spotId);
    if (spot === undefined) {
      continue;
    }
    results.push({
      spot: spot,
      score: item.score,
      matchPercent: item.matchPercent,
      reason: item.reason,
      hashtagMatches: item.hashtagMatches,
      season: getSeasonInfo(spot.id, stored.month),
    });
  }

  if (results.length === 0) {
    return null;
  }

  return {
    results: results,
    textWeights: stored.textWeights,
    isAIRecommendation: stored.isAIRecommendation,
    hashtagSummaries: stored.hashtagSummaries,
    month: stored.month,
    excludedCount: stored.excludedCount,
    postPlaceMatches: stored.postPlaceMatches,
  };
}
