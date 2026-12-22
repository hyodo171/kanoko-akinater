// =============================================
// スタンプラリーと称号の読み書き
//
// スタンプ = 「提案された観光地（suggested_spots）」かつ「行ったことある（visits）」
// 付けている称号は user_profiles に保存する。
// =============================================

import "server-only";
import { z } from "zod";
import { findSpot } from "@/lib/spots";
import type { Spot } from "@/lib/spots";
import { findTitle, getEarnedTitleIds } from "@/lib/titles";
import type { Title } from "@/lib/titles";
import { getDatabase } from "./database";

// スタンプ帳の1マス分
export type StampSlot = {
  spot: Spot;
  firstSuggestedAt: string; // 最初に提案された日時（UTC）
  visitedAt: string | null; // 「行ったことある」を付けた日時（UTC）。まだなら null（スタンプなし）
};

const StampRowSchema = z.object({
  spot_id: z.string(),
  first_suggested_at: z.string(),
  visited_at: z.string().nullable(),
});

const TitleRowSchema = z.object({
  title_id: z.string().nullable(),
});

// 提案された観光地を、最初に提案された順に返す（スタンプが押されているかどうかも付ける）
// LEFT JOIN は「つながる行がなくても、左の表の行は残す」という意味（行っていなければ visited_at が NULL）
export function listStampSlots(userId: number): StampSlot[] {
  const rows = getDatabase()
    .prepare(
      `SELECT suggested_spots.spot_id, suggested_spots.first_suggested_at, visits.created_at AS visited_at
       FROM suggested_spots
       LEFT JOIN visits ON visits.user_id = suggested_spots.user_id AND visits.spot_id = suggested_spots.spot_id
       WHERE suggested_spots.user_id = ?
       ORDER BY suggested_spots.first_suggested_at, suggested_spots.rowid`,
    )
    .all(userId);

  const slots: StampSlot[] = [];
  for (const row of rows) {
    const checked = StampRowSchema.parse(row);
    const spot = findSpot(checked.spot_id);
    if (spot === undefined) {
      continue; // spots.json から消えた観光地は飛ばす
    }
    slots.push({ spot, firstSuggestedAt: checked.first_suggested_at, visitedAt: checked.visited_at });
  }
  return slots;
}

// スタンプを押した観光地を返す
export function getStampedSpots(userId: number): Spot[] {
  const stamped: Spot[] = [];
  for (const slot of listStampSlots(userId)) {
    if (slot.visitedAt !== null) {
      stamped.push(slot.spot);
    }
  }
  return stamped;
}

// 手に入れた称号を返す
export function getEarnedTitles(userId: number): Title[] {
  const earned: Title[] = [];
  for (const titleId of getEarnedTitleIds(getStampedSpots(userId))) {
    const title = findTitle(titleId);
    if (title !== undefined) {
      earned.push(title);
    }
  }
  return earned;
}

// 付けている称号の id（付けていなければ null）
export function getSelectedTitleId(userId: number): string | null {
  const row = getDatabase().prepare("SELECT title_id FROM user_profiles WHERE user_id = ?").get(userId);
  if (row === undefined) {
    return null;
  }
  return TitleRowSchema.parse(row).title_id;
}

// 付ける称号を保存する（null なら外す）。
// ON CONFLICT ... DO UPDATE は「すでに行があれば、新しく作らずに書き換える」という意味。
export function saveSelectedTitleId(userId: number, titleId: string | null): void {
  getDatabase()
    .prepare(
      `INSERT INTO user_profiles (user_id, title_id) VALUES (?, ?)
       ON CONFLICT (user_id) DO UPDATE SET title_id = excluded.title_id`,
    )
    .run(userId, titleId);
}

// 名前の横に出す称号の名前（付けていない・もう条件を満たしていないときは null）
export function getDisplayTitleName(userId: number): string | null {
  const titleId = getSelectedTitleId(userId);
  if (titleId === null) {
    return null;
  }

  // 「行ったことある」を外してスタンプが減ったときなどは、出さない
  const earnedIds = getEarnedTitleIds(getStampedSpots(userId));
  if (!earnedIds.includes(titleId)) {
    return null;
  }
  return findTitle(titleId)?.name ?? null;
}

// 何人分かの「名前の横に出す称号」をまとめて調べる（投稿の一覧で使う）
export function getDisplayTitleNames(userIds: number[]): Map<number, string> {
  const names = new Map<number, string>();
  const checkedIds = new Set<number>(); // もう調べた人（同じ人を何度も調べないため）
  for (const userId of userIds) {
    if (checkedIds.has(userId)) {
      continue;
    }
    checkedIds.add(userId);
    const name = getDisplayTitleName(userId);
    if (name !== null) {
      names.set(userId, name);
    }
  }
  return names;
}

// その観光地が、一度でも提案されたことがあるか（あれば「行ったことある」でスタンプが押される）
export function isSuggestedSpot(userId: number, spotId: string): boolean {
  const row = getDatabase()
    .prepare("SELECT 1 FROM suggested_spots WHERE user_id = ? AND spot_id = ?")
    .get(userId, spotId);
  return row !== undefined;
}
