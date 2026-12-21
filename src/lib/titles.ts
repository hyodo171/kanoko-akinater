// =============================================
// スタンプラリーの称号
//
// スタンプ … 一度でも提案された観光地に「行ったことある」を付けると、1つもらえる。
// 称号   … スタンプの数や、エリアごとのスタンプの数で手に入る。
//           手に入れた称号から1つ選んで、投稿の名前の横に付けられる。
//
// 称号の名前や、もらえる数を変えたいときは、このファイルだけを直せばよい。
// =============================================

import { spots } from "./spots";
import type { Spot } from "./spots";

// 称号1つ分
export type Title = {
  id: string; // 称号を見分けるための名前（例: "count-10", "region-kamakura"）
  name: string; // 画面に出す名前（例: "かながわ旅人"）
  condition: string; // もらえる条件の説明（例: "スタンプを10個集める"）
};

// ---------- スタンプの数でもらえる称号 ----------

const COUNT_TITLES: { count: number; name: string }[] = [
  { count: 1, name: "はじめの一歩" },
  { count: 3, name: "かながわ散歩人" },
  { count: 5, name: "週末トラベラー" },
  { count: 10, name: "かながわ旅人" },
  { count: 20, name: "旅の達人" },
  { count: 30, name: "かながわマイスター" },
  { count: 50, name: "伝説の旅人" },
];

// ---------- エリアのスタンプの数でもらえる称号 ----------

// 同じエリアで、この数だけスタンプを集めると「〇〇通」の称号がもらえる
export const REGION_TITLE_COUNT = 3;

// エリアの一覧（spots.json に出てくる順。同じエリアは1回だけ）
const regions: { region: string; label: string }[] = [];
for (const spot of spots) {
  if (!regions.some((item) => item.region === spot.region)) {
    regions.push({ region: spot.region, label: spot.regionLabel });
  }
}

// ---------- 称号の一覧 ----------

function countTitleId(count: number): string {
  return `count-${count}`;
}

function regionTitleId(region: string): string {
  return `region-${region}`;
}

// すべての称号（数の称号 → エリアの称号の順）
export const titles: Title[] = [];
for (const item of COUNT_TITLES) {
  titles.push({ id: countTitleId(item.count), name: item.name, condition: `スタンプを${item.count}個集める` });
}
for (const item of regions) {
  titles.push({
    id: regionTitleId(item.region),
    name: `${item.label}通`,
    condition: `${item.label}エリアでスタンプを${REGION_TITLE_COUNT}個集める`,
  });
}

// id から称号を探す（見つからなければ undefined）
export function findTitle(titleId: string): Title | undefined {
  return titles.find((title) => title.id === titleId);
}

// ---------- 手に入れた称号を調べる ----------

// スタンプを押した観光地から、手に入れた称号の id を返す
export function getEarnedTitleIds(stampedSpots: Spot[]): string[] {
  const earned: string[] = [];

  // スタンプの数
  for (const item of COUNT_TITLES) {
    if (stampedSpots.length >= item.count) {
      earned.push(countTitleId(item.count));
    }
  }

  // エリアごとのスタンプの数
  for (const item of regions) {
    let count = 0;
    for (const spot of stampedSpots) {
      if (spot.region === item.region) {
        count += 1;
      }
    }
    if (count >= REGION_TITLE_COUNT) {
      earned.push(regionTitleId(item.region));
    }
  }

  return earned;
}

// 次の「数の称号」と、それに必要なスタンプの数（全部手に入れていたら null）
export function getNextCountTitle(stampCount: number): { name: string; count: number } | null {
  for (const item of COUNT_TITLES) {
    if (stampCount < item.count) {
      return { name: item.name, count: item.count };
    }
  }
  return null;
}
