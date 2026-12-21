// =============================================
// 提案の履歴の Server Function
// =============================================

"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { deleteDiagnosis } from "@/lib/db/diagnoses";

// 履歴を1件消す（自分の履歴だけ。他の人の id を渡されても、SQL の WHERE で絞るので消えない）
export async function removeDiagnosis(diagnosisId: number): Promise<void> {
  const user = await getCurrentUser();
  if (user === null) {
    throw new Error("ログインが必要です");
  }
  if (!Number.isInteger(diagnosisId)) {
    throw new Error("履歴が正しくありません");
  }

  deleteDiagnosis(user.id, diagnosisId);

  // 一覧とホームを作り直して、消えたことを画面に反映する
  revalidatePath("/history");
  revalidatePath("/");
}
