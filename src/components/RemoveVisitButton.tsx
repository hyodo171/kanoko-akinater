// =============================================
// スタンプ帳の「行ったことある」を外すボタン
// =============================================

"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setVisited } from "@/app/result/actions";

type Props = {
  spotId: string;
  spotName: string;
};

export default function RemoveVisitButton({ spotId, spotName }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm(`「${spotName}」の「行ったことある」を外しますか？（スタンプも外れます）`)) {
      return;
    }
    startTransition(async () => {
      try {
        await setVisited(spotId, false);
        router.refresh(); // ページを作り直して、外したことを画面に反映する
      } catch (error) {
        console.error(error);
        window.alert("外せませんでした。");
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
      {isPending ? "外しています…" : "外す"}
    </button>
  );
}
