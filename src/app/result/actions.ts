// =============================================
// 結果ページ・スタンプ帳から呼び出す Server Function
// =============================================

"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getEarnedTitles, isSuggestedSpot } from "@/lib/db/stamps";
import { addVisit, removeVisit } from "@/lib/db/visits";
import type { VisitResult } from "@/lib/spotPostPreview";
import { findSpot } from "@/lib/spots";

// 「行ったことある」の印を付ける（visited が true）・外す（false）。
// 提案されたことのある観光地なら、印を付けるとスタンプが押される。
// 保存したあとの状態と、新しく押されたスタンプ・手に入れた称号を返す。
export async function setVisited(spotId: string, visited: boolean): Promise<VisitResult> {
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

  // 印を付ける前に持っていた称号（新しく手に入れたものを見つけるため）
  const titleIdsBefore = getEarnedTitles(user.id).map((title) => title.id);

  if (visited) {
    addVisit(user.id, spotId);
  } else {
    removeVisit(user.id, spotId);
  }

  // 新しく手に入れた称号
  const newTitleNames: string[] = [];
  for (const title of getEarnedTitles(user.id)) {
    if (!titleIdsBefore.includes(title.id)) {
      newTitleNames.push(title.name);
    }
  }

  // スタンプ帳とホームを作り直して、変わったことを画面に反映する
  revalidatePath("/stamps");
  revalidatePath("/");

  return {
    visited,
    stampAdded: visited && isSuggestedSpot(user.id, spotId),
    newTitleNames,
  };
}
