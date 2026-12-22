// =============================================
// 季節（見ごろ・休みの時期）のデータ（src/data/seasons.json）を読み込む
//
// seasons.json は { 観光地のid: [ { months: [6], label: "アジサイ" }, ... ] } という形。
//  - months  … その時期の月（1〜12）
//  - label   … 画面に出す文（例: "アジサイ"）
//  - closed  … true なら「その時期は休み・楽しめない」という意味（なければ見ごろ）
// 季節に関係ない観光地は書いていない（加点も減点もしない）。
// =============================================

import { z } from "zod";
import seasonsJson from "@/data/seasons.json";

// 見ごろの月に足す点数（ハッシュタグの 3 より小さくして、ほかの好みより強くなりすぎないようにする）
export const SEASON_BONUS = 2;

// 休みの月に引く点数
export const SEASON_CLOSED_PENALTY = 4;

// 季節の情報1つ分
const SeasonEntrySchema = z.object({
  months: z.array(z.number().int().min(1).max(12)),
  label: z.string(),
  closed: z.boolean().optional(),
});

const SeasonsSchema = z.record(z.string(), z.array(SeasonEntrySchema));

// 観光地1か所の、ある月の季節の情報
export type SeasonInfo = {
  highlights: string[]; // その月の見ごろ（例: ["アジサイ"]）。なければ空の配列
  closedNote: string | null; // その月に休みなら、その説明。休みでなければ null
};

// 検査表でチェックしてから読み込む（形がおかしいと、ここでエラーになって教えてくれる）
const seasons = SeasonsSchema.parse(seasonsJson);

// 観光地のある月の季節の情報を返す（month が null なら、何もない扱い）
export function getSeasonInfo(spotId: string, month: number | null): SeasonInfo {
  const info: SeasonInfo = { highlights: [], closedNote: null };
  if (month === null) {
    return info;
  }

  const entries = seasons[spotId] ?? [];
  for (const entry of entries) {
    if (!entry.months.includes(month)) {
      continue;
    }
    if (entry.closed === true) {
      info.closedNote = entry.label;
    } else {
      info.highlights.push(entry.label);
    }
  }
  return info;
}

// 観光地の見ごろを、月に関係なくすべて返す（休みの時期は入れない）
// ハッシュタグ検索で「#紅葉」→ 長谷寺 のように、見ごろの言葉からも探せるようにするために使う
export function getSeasonHighlights(spotId: string): { label: string; months: number[] }[] {
  const highlights: { label: string; months: number[] }[] = [];
  for (const entry of seasons[spotId] ?? []) {
    if (entry.closed !== true) {
      highlights.push({ label: entry.label, months: entry.months });
    }
  }
  return highlights;
}

// 季節による点数（見ごろなら加点、休みなら減点）
export function calcSeasonScore(info: SeasonInfo): number {
  let score = 0;
  if (info.highlights.length > 0) {
    score += SEASON_BONUS;
  }
  if (info.closedNote !== null) {
    score -= SEASON_CLOSED_PENALTY;
  }
  return score;
}
