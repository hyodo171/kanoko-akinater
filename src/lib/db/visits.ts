// =============================================
// 行ったことある場所（visits テーブル）の読み書き
// =============================================

import "server-only";
import { z } from "zod";
import { getDatabase } from "./database";

const VisitRowSchema = z.object({
  spot_id: z.string(),
});

// そのユーザーが「行ったことある」にした観光地の id の一覧を返す
export function getVisitedSpotIds(userId: number): string[] {
  const rows = getDatabase().prepare("SELECT spot_id FROM visits WHERE user_id = ?").all(userId);

  const spotIds: string[] = [];
  for (const row of rows) {
    spotIds.push(VisitRowSchema.parse(row).spot_id);
  }
  return spotIds;
}

// 「行ったことある」にする。
// INSERT OR IGNORE は「すでに同じ行があれば何もしない」という意味（2回押してもエラーにならない）
export function addVisit(userId: number, spotId: string): void {
  getDatabase().prepare("INSERT OR IGNORE INTO visits (user_id, spot_id) VALUES (?, ?)").run(userId, spotId);
}

// 「行ったことある」を取り消す
export function removeVisit(userId: number, spotId: string): void {
  getDatabase().prepare("DELETE FROM visits WHERE user_id = ? AND spot_id = ?").run(userId, spotId);
}
