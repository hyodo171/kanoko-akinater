// =============================================
// ハッシュタグで見つかった観光地を、提案に必ず入れるための関数
//
// ハッシュタグは「ここに行きたい」というはっきりした希望なので、
// 見つかった観光地が、ほかの回答と合わずに順位が低くても、提案の中に入れる。
//  例: 「#大仏」と書いたら、鎌倉大仏が 66位 でも、提案の5か所の中に入れる
//
// どちらの関数も、元の配列は変えずに、新しい配列を返す。
// =============================================

import type { RankedSpot } from "./recommend";

// その観光地で、このハッシュタグが見つかったかどうか
function hasHashtag(result: RankedSpot, hashtag: string): boolean {
  return result.hashtagMatches.some((match) => match.hashtag === hashtag);
}

// ハッシュタグごとに、見つかった観光地のうち、点数が一番高いものを1つずつ選ぶ
// ruleResults: ルールで計算した結果（点数の高い順に並んでいるもの）
// 同じ観光地が2つのハッシュタグで選ばれたときは、1回だけ入れる。
export function findBestHashtagSpots(ruleResults: RankedSpot[], hashtags: string[]): RankedSpot[] {
  const bestSpots: RankedSpot[] = [];

  for (const hashtag of hashtags) {
    // 点数の高い順に並んでいるので、最初に見つかったものが一番点数が高い
    const best = ruleResults.find((result) => hasHashtag(result, hashtag));
    if (best === undefined) {
      continue; // このハッシュタグは、どの観光地でも見つからなかった
    }

    const isAlreadyIn = bestSpots.some((spot) => spot.spot.id === best.spot.id);
    if (!isAlreadyIn) {
      bestSpots.push(best);
    }
  }

  return bestSpots;
}

// その観光地を提案から外しても、見つかったハッシュタグが全部、ほかの観光地に残るかどうか
// 例: 「#寺」が5か所全部で見つかっているなら、1か所外しても、「#寺」の観光地はまだ4か所ある
function isCoveredByOthers(target: RankedSpot, results: RankedSpot[]): boolean {
  return target.hashtagMatches.every((match) => {
    return results.some((result) => result !== target && hasHashtag(result, match.hashtag));
  });
}

// 入れ替えてよい観光地が、提案の何番目にあるかを、下の順位から探す（なければ null）
//  1. ハッシュタグと関係ない観光地
//  2. 1 がなければ、外してもハッシュタグが減らない観光地
//     （「#寺 #岡本太郎」のように、たくさん見つかる言葉と一緒に書かれたときのため）
function findReplaceIndex(results: RankedSpot[]): number | null {
  for (let index = results.length - 1; index >= 0; index--) {
    if (results[index].hashtagMatches.length === 0) {
      return index;
    }
  }
  for (let index = results.length - 1; index >= 0; index--) {
    if (isCoveredByOthers(results[index], results)) {
      return index;
    }
  }
  return null;
}

// 提案の中に、ハッシュタグで見つかった観光地が入っていなければ入れる
// results: 提案する観光地（AI またはルールで並べたもの）
// ruleResults: ルールで計算した、すべての観光地の結果（点数の高い順）
//
// 入れるときは、下の順位から、外してもよい観光地を探して入れ替える（findReplaceIndex）。
export function includeHashtagSpots(results: RankedSpot[], ruleResults: RankedSpot[], hashtags: string[]): RankedSpot[] {
  const newResults = [...results];

  for (const hashtag of hashtags) {
    // もう提案の中に、このハッシュタグが見つかった観光地があれば、何もしない
    if (newResults.some((result) => hasHashtag(result, hashtag))) {
      continue;
    }

    // このハッシュタグが見つかった観光地のうち、点数が一番高いもの
    const best = ruleResults.find((result) => hasHashtag(result, hashtag));
    if (best === undefined) {
      continue; // どの観光地でも見つからなかった
    }

    const index = findReplaceIndex(newResults);
    if (index !== null) {
      newResults[index] = best;
    }
  }

  return newResults;
}
