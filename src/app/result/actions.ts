// =============================================
// 結果ページから呼び出す Server Function
// =============================================

"use server";

import { getCurrentUser } from "@/lib/auth/currentUser";
import { addVisit, removeVisit } from "@/lib/db/visits";
import { findSpot } from "@/lib/spots";

// 「行ったことある」の印を付ける（visited が true）・外す（false）。
// 保存したあとの状態を返す。
export async function setVisited(spotId: string, visited: boolean): Promise<boolean> {
  // だれの印かは、ブラウザから受け取らず、ログイン中のユーザーから決める
  const user = await getCurrentUser();
  if (user === null) {
    throw new Error("ログインが必要です");
  }

  // ブラウザから届いた値は信用せず、確かめる
  if (typeof spotId !== "string" || findSpot(spotId) === undefined) {
    throw new Error("観光地が見つかりません");
  }
  if (typeof visited !== "boolean") {
    throw new Error("値が正しくありません");
  }

  if (visited) {
    addVisit(user.id, spotId);
  } else {
    removeVisit(user.id, spotId);
  }
  return visited;
}
