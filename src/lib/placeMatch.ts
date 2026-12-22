// =============================================
// 投稿で書かれた「場所の名前」に近い観光地を、名前で探す
//
// 投稿フォームで1文字打つたびに、ブラウザで動かす（サーバーへの通信や AI は使わない）。
// そのため、spots.json は読み込まず、id・名前・市区町村だけの一覧を受け取って探す。
// （spots.json をここで import すると、説明文などの大きなデータまでブラウザに送られてしまう）
// =============================================

// 観光地の名前の情報（ブラウザに送るので、必要な分だけにする）
export type SpotChoice = {
  id: string;
  name: string;
  area: string;
};

// 候補として出す最大の数
export const MAX_PLACE_CANDIDATES = 6;

// 「似ている」とみなす、2文字ずつの組の重なりの割合（0〜1。大きいほど厳しい）
const MIN_SIMILARITY = 0.4;

// 「打っている途中」とみなす、書いた文字のうち観光地の名前に入っている文字の割合（0〜1）
// 例: 「鎌倉の大」は、鎌・倉・大 の3文字が「鎌倉大仏」に入っている（4文字中3文字 = 0.75）
const MIN_COVERAGE = 0.7;

// 文字の割合で候補にするのは、この文字数から（2文字だと、たまたま1文字同じだけで当たってしまう）
const MIN_COVERAGE_LENGTH = 3;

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

// （ ）の中の文字が、市区町村の名前かどうか
// 同じ名前の観光地は「海蔵寺（鎌倉市）」「杉山神社（横浜市都筑区中川）」のように、市区町村を付けて見分けている
// area: 観光地の市区町村（例: "鎌倉市"、"足柄下郡箱根町"）
function isAreaName(insideText: string, area: string): boolean {
  const town = area.replace(/^.+郡/, ""); // 「足柄下郡箱根町」→「箱根町」
  return insideText.startsWith(town) || town.startsWith(insideText);
}

// 観光地の名前の呼び方の一覧（そろえた形）
// 例: 「鎌倉大仏（高徳院）」→ 鎌倉大仏高徳院・鎌倉大仏・高徳院
//     「さがみ湖MORI MORI（旧 相模湖プレジャーフォレスト）」→ … ・さがみ湖morimori・相模湖プレジャーフォレスト
//     「海蔵寺（鎌倉市）」→ 海蔵寺鎌倉市・海蔵寺（（ ）の中が市区町村なら、場所の名前ではないので入れない）
function getSpotNames(spot: SpotChoice): string[] {
  const spotName = spot.name;
  const names: string[] = [normalizePlaceName(spotName)];

  // （ ）の前の部分
  const parenStart = spotName.indexOf("（");
  if (parenStart > 0) {
    names.push(normalizePlaceName(spotName.slice(0, parenStart)));
  }

  // （ ）の中の部分（「旧」は消す）
  const insideMatch = spotName.match(/（(.+?)）/);
  if (insideMatch !== null && !isAreaName(insideMatch[1], spot.area)) {
    names.push(normalizePlaceName(insideMatch[1].replace(/^旧\s*/, "")));
  }

  // 空になったもの・同じものは除く
  const result: string[] = [];
  for (const name of names) {
    if (name !== "" && !result.includes(name)) {
      result.push(name);
    }
  }
  return result;
}

// 2文字ずつの組を作る（例: "鎌倉大仏" → 鎌倉・倉大・大仏）
function makePairs(text: string): string[] {
  const pairs: string[] = [];
  for (let i = 0; i < text.length - 1; i++) {
    pairs.push(text.slice(i, i + 2));
  }
  return pairs;
}

// 2つの名前がどのくらい似ているか（0〜1）。2文字ずつの組が、どのくらい重なっているかで測る。
// 例: 「鎌倉の大仏」と「鎌倉大仏」は、鎌倉・大仏 の2組が重なるので似ている
function calcSimilarity(a: string, b: string): number {
  const pairsA = makePairs(a);
  const pairsB = makePairs(b);
  if (pairsA.length === 0 || pairsB.length === 0) {
    return 0;
  }

  let shared = 0;
  const restB = [...pairsB]; // 同じ組を2回数えないように、使った組は消していく
  for (const pair of pairsA) {
    const index = restB.indexOf(pair);
    if (index !== -1) {
      shared += 1;
      restB.splice(index, 1);
    }
  }
  return (2 * shared) / (pairsA.length + pairsB.length);
}

// 書いた文字のうち、観光地の名前に入っている文字の割合（0〜1）
// 打っている途中の名前（「鎌倉の大」）や、少し言い方が違う名前でも候補に出すために使う
function calcCoverage(input: string, name: string): number {
  if (input.length === 0) {
    return 0;
  }
  let found = 0;
  let rest = name; // 同じ文字を2回数えないように、見つけた文字は消していく
  for (const char of input) {
    const index = rest.indexOf(char);
    if (index !== -1) {
      found += 1;
      rest = rest.slice(0, index) + rest.slice(index + 1);
    }
  }
  return found / input.length;
}

// 書かれた名前と、観光地1か所の近さの点数（大きいほど近い。0 なら候補にしない）
//   100: 名前がそのまま一致
//    80: 観光地の名前が、書かれた名前で始まる（「鶴岡」→ 鶴岡八幡宮）
//    60: どちらかが、もう一方を含む（「中華街」→ 横浜中華街）
//  0〜50: 2文字ずつの組が似ている（「鎌倉の大仏」→ 鎌倉大仏）
//  0〜40: 書いた文字の多くが、観光地の名前に入っている（打っている途中の「鎌倉の大」→ 鎌倉大仏）
function calcMatchScore(input: string, spot: SpotChoice): number {
  let best = 0;
  for (const name of getSpotNames(spot)) {
    let score = 0;
    if (name === input) {
      score = 100;
    } else if (name.startsWith(input)) {
      score = 80;
    } else if (name.includes(input) || input.includes(name)) {
      score = 60;
    } else {
      const similarity = calcSimilarity(input, name);
      const coverage = calcCoverage(input, name);
      if (similarity >= MIN_SIMILARITY) {
        score = Math.round(similarity * 50);
      } else if (input.length >= MIN_COVERAGE_LENGTH && coverage >= MIN_COVERAGE) {
        score = Math.round(coverage * 40);
      }
    }
    best = Math.max(best, score);
  }
  return best;
}

// 書かれた名前に近い観光地を、近い順に返す（最大 MAX_PLACE_CANDIDATES 件）
export function findPlaceCandidates(placeName: string, spotList: SpotChoice[]): SpotChoice[] {
  const input = normalizePlaceName(placeName);
  // 1文字だけだと、ほとんどの観光地が当たってしまうので、1文字は「そのまま一致」だけにする
  if (input === "") {
    return [];
  }

  const scored: { spot: SpotChoice; score: number }[] = [];
  for (const spot of spotList) {
    const score = calcMatchScore(input, spot);
    if (score === 0) {
      continue;
    }
    if (input.length < 2 && score < 100) {
      continue;
    }
    scored.push({ spot: spot, score: score });
  }

  // 点数の高い順に並べる（同じ点数なら、もとの並び順のまま）
  scored.sort((a, b) => b.score - a.score);

  const candidates: SpotChoice[] = [];
  for (const item of scored.slice(0, MAX_PLACE_CANDIDATES)) {
    candidates.push(item.spot);
  }
  return candidates;
}

// 書かれた名前と、名前がそのまま一致する観光地（なければ undefined）
// 候補を選ばずに投稿したときに、アプリの観光地と同じ名前なら、その観光地の口コミにするために使う
// 同じ名前の観光地が2つ以上あるとき（「杉山神社」など）は、どれのことか分からないので undefined を返す
export function findExactPlace(placeName: string, spotList: SpotChoice[]): SpotChoice | undefined {
  const input = normalizePlaceName(placeName);
  if (input === "") {
    return undefined;
  }

  const matches: SpotChoice[] = [];
  for (const spot of spotList) {
    // （ ）まで全部同じなら、その観光地に決まり
    if (normalizePlaceName(spot.name) === input) {
      return spot;
    }
    if (getSpotNames(spot).includes(input)) {
      matches.push(spot);
    }
  }

  if (matches.length === 1) {
    return matches[0];
  }
  return undefined;
}
