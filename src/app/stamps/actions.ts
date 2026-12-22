// =============================================
// スタンプ帳の Server Function
// =============================================

"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { getEarnedTitles, saveSelectedTitleId } from "@/lib/db/stamps";
import { getText } from "@/lib/formData";

// 名前の横に付ける称号を選ぶ（フォームから呼ぶ）。titleId が空なら、称号を外す。
export async function selectTitle(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (user === null) {
    throw new Error("ログインが必要です");
  }

  const titleId = getText(formData, "titleId");
  if (titleId === "") {
    saveSelectedTitleId(user.id, null);
  } else {
    // 手に入れていない称号は付けられない（ブラウザから届いた値は信用しない）
    const isEarned = getEarnedTitles(user.id).some((title) => title.id === titleId);
    if (!isEarned) {
      throw new Error("まだ手に入れていない称号です");
    }
    saveSelectedTitleId(user.id, titleId);
  }

  revalidatePath("/stamps");
  revalidatePath("/posts");
}
