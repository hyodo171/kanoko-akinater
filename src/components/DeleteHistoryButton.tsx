// =============================================
// 提案の履歴を1件消すボタン
// 消す前に「本当に消しますか？」と確かめるので、ブラウザで動かす。
// =============================================

"use client";

import { useTransition } from "react";
import { removeDiagnosis } from "@/app/history/actions";

type Props = {
  diagnosisId: number;
};

export default function DeleteHistoryButton({ diagnosisId }: Props) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm("この提案を履歴から消しますか？（元に戻せません）")) {
      return;
    }
    startTransition(async () => {
      try {
        await removeDiagnosis(diagnosisId);
      } catch (error) {
        console.error(error);
        window.alert("消せませんでした。");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className="text-xs text-slate-500 underline hover:text-red-700 disabled:opacity-50"
    >
      {isPending ? "消しています…" : "消す"}
    </button>
  );
}
