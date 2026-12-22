// =============================================
// ハッシュタグ検索
//
// 最後の自由入力に「#アジサイ」のように書かれた単語を取り出し、
// 観光地の名前・短い紹介文・豆知識・長い説明文の中から探す。
// 観光地の文で見つからなかったときは、その観光地への「みんなの投稿」の本文からも探す。
// アプリにない場所の投稿（新しい場所の紹介）で見つかったものは、別の一覧として返す。
// AI は使わず、文字が含まれているかどうかだけで決めるので、いつも同じ結果になる。
// =============================================

import { getSeasonHighlights } from "./seasons";
import type { Spot } from "./spots";

// 1回の診断で使うハッシュタグの最大の数（書きすぎても、ここまでしか使わない）
export const MAX_HASHTAGS = 5;

// ハッシュタグ1つが、ある観光地で見つかったときの記録
export type HashtagMatch = {
  hashtag: string; // 書かれたハッシュタグ（「#」は付けない。例: "アジサイ"）
  evidence: string; // 見つかった文（例: "アジサイの名所として知られる"）。利用者に見せる
};

// ハッシュタグ1つについて、どの観光地で見つかったかのまとめ
export type HashtagSummary = {
  hashtag: string; // 書かれたハッシュタグ
  spotNames: string[]; // 見つかった観光地の名前（見つからなければ空の配列）
};

// アプリにない場所の投稿で、ハッシュタグが見つかったときの記録
export type PostPlaceMatch = {
  postId: number;
  placeName: string; // 投稿された場所の名前
  placeArea: string | null; // 市区町村（書かれていなければ null）
  hashtags: string[]; // 見つかったハッシュタグ
  evidence: string; // 見つかった文（最初に見つかったもの）
};

// 検索に使う「アプリにない場所の投稿」の形
export type PlacePostForSearch = {
  id: number;
  placeName: string;
  placeArea: string | null;
  body: string;
};

// 見つかった文として見せる長さの上限（長い文は、ここで切って「…」を付ける）
const MAX_EVIDENCE_LENGTH = 80;

// ---------- ハッシュタグを取り出す ----------

// 文章から「#」の後ろの単語を取り出す。同じ単語は1回だけにする。
// 例: "海が見たい #アジサイ #大仏" → ["アジサイ", "大仏"]
export function extractHashtags(text: string): string[] {
  // 正規表現（文字の並びのパターン）の意味:
  //   [#＃]          半角の「#」か全角の「＃」
  //   ([^\s#＃、。,]+) そのあとに続く、空白・#・句読点 以外の文字の並び（ここが単語）
  //   g              文章の中から、当てはまるものを全部探す
  const pattern = /[#＃]([^\s#＃、。,，.!！?？]+)/g;

  const hashtags: string[] = [];
  // matchAll は、当てはまったものを1つずつ取り出せる関数
  for (const found of text.matchAll(pattern)) {
    const word = found[1]; // [1] は、パターンの ( ) で囲んだ部分（単語）
    if (!hashtags.includes(word)) {
      hashtags.push(word);
    }
    if (hashtags.length >= MAX_HASHTAGS) {
      break;
    }
  }
  return hashtags;
}

// ---------- 文字の書き方の揺れをそろえる ----------

// 比べる前に、文字の書き方をそろえる。
//   - 全角の英数字は半角に、半角のカタカナは全角にする（normalize("NFKC")）
//   - 英字は小文字にする
//   - カタカナはひらがなにする（「アジサイ」と「あじさい」を同じものとして扱うため）
function normalizeText(text: string): string {
  const unified = text.normalize("NFKC").toLowerCase();

  let result = "";
  for (const char of unified) {
    const code = char.charCodeAt(0);
    // 「ァ」(0x30A1)〜「ヶ」(0x30F6) のカタカナは、文字の番号から 0x60 を引くとひらがなになる
    if (code >= 0x30a1 && code <= 0x30f6) {
      result += String.fromCharCode(code - 0x60);
    } else {
      result += char;
    }
  }
  return result;
}

// 文章の中に単語が含まれているか（書き方の揺れはそろえてから比べる）
function containsWord(text: string, word: string): boolean {
  return normalizeText(text).includes(normalizeText(word));
}

// ---------- 観光地の中から探す ----------

// 文章を「。」や改行で区切り、単語が入っている最初の1文を返す（なければ null）
function findSentence(text: string, word: string): string | null {
  // [。！？!?\n] は「。・！・？・改行のどれか」で区切るという意味
  const sentences = text.split(/[。！？!?\n]/);
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (trimmed !== "" && containsWord(trimmed, word)) {
      if (trimmed.length > MAX_EVIDENCE_LENGTH) {
        return `${trimmed.slice(0, MAX_EVIDENCE_LENGTH)}…`;
      }
      return trimmed;
    }
  }
  return null;
}

// ハッシュタグ1つを、観光地への投稿の本文の中から探す（見つかったら、見せる文を返す）
function findInPosts(postTexts: string[], hashtag: string): string | null {
  for (const text of postTexts) {
    const sentence = findSentence(text, hashtag);
    if (sentence !== null) {
      return `みんなの投稿より「${sentence}」`;
    }
  }
  return null;
}

// ハッシュタグ1つを、観光地1か所の中から探す。
// 見つかったら「どの文で見つかったか」を返し、見つからなければ null を返す。
// 利用者に見せる文として一番わかりやすいものから順に探す（豆知識 → 紹介文 → 名前 → 説明文 → 季節の見ごろ）。
function findInSpot(spot: Spot, hashtag: string): string | null {
  for (const fact of spot.facts) {
    if (containsWord(fact, hashtag)) {
      return fact;
    }
  }

  if (containsWord(spot.summary, hashtag)) {
    return spot.summary;
  }

  if (containsWord(spot.name, hashtag)) {
    return spot.name;
  }

  // 長い説明文は、そのまま見せると長すぎるので、「。」で区切った1文だけを返す
  const sentences = spot.description.split("。");
  for (const sentence of sentences) {
    if (containsWord(sentence, hashtag)) {
      return `${sentence}。`;
    }
  }

  // 季節の見ごろ（seasons.json）からも探す（例: 「#紅葉」→ 長谷寺の「紅葉（11・12月）」）
  for (const highlight of getSeasonHighlights(spot.id)) {
    if (containsWord(highlight.label, hashtag)) {
      return `季節の見ごろ: ${highlight.label}（${highlight.months.join("・")}月）`;
    }
  }

  return null;
}

// 観光地1か所で見つかったハッシュタグを、すべて集める
// postTexts: この観光地への「みんなの投稿」の本文（渡さなければ、投稿からは探さない）
export function findHashtagMatches(spot: Spot, hashtags: string[], postTexts: string[] = []): HashtagMatch[] {
  const matches: HashtagMatch[] = [];

  for (const hashtag of hashtags) {
    // 観光地の文で見つからなければ、投稿の本文から探す
    let evidence = findInSpot(spot, hashtag);
    if (evidence === null) {
      evidence = findInPosts(postTexts, hashtag);
    }
    if (evidence !== null) {
      matches.push({ hashtag, evidence });
    }
  }

  return matches;
}

// ハッシュタグごとに、見つかった観光地の名前をまとめる（結果ページの表示に使う）
// postTextsBySpot: 観光地の id ごとの「みんなの投稿」の本文（渡さなければ、投稿からは探さない）
export function summarizeHashtags(
  hashtags: string[],
  allSpots: Spot[],
  postTextsBySpot: Map<string, string[]> = new Map(),
): HashtagSummary[] {
  const summaries: HashtagSummary[] = [];

  for (const hashtag of hashtags) {
    const spotNames: string[] = [];
    for (const spot of allSpots) {
      const postTexts = postTextsBySpot.get(spot.id) ?? [];
      if (findInSpot(spot, hashtag) !== null || findInPosts(postTexts, hashtag) !== null) {
        spotNames.push(spot.name);
      }
    }
    summaries.push({ hashtag, spotNames });
  }

  return summaries;
}

// アプリにない場所の投稿の中から、ハッシュタグが見つかったものを集める（新しい投稿から順に）
export function findPostPlaceMatches(hashtags: string[], posts: PlacePostForSearch[]): PostPlaceMatch[] {
  const matches: PostPlaceMatch[] = [];
  if (hashtags.length === 0) {
    return matches;
  }

  for (const post of posts) {
    // 場所の名前・市区町村・本文をまとめて1つの文章として探す
    const searchText = `${post.placeName}\n${post.placeArea ?? ""}\n${post.body}`;

    const foundHashtags: string[] = [];
    let evidence = "";
    for (const hashtag of hashtags) {
      const sentence = findSentence(searchText, hashtag);
      if (sentence === null) {
        continue;
      }
      foundHashtags.push(hashtag);
      if (evidence === "") {
        evidence = sentence;
      }
    }

    if (foundHashtags.length > 0) {
      matches.push({
        postId: post.id,
        placeName: post.placeName,
        placeArea: post.placeArea,
        hashtags: foundHashtags,
        evidence,
      });
    }
  }

  return matches;
}
