// =============================================
// 投稿を消すボタン（自分の投稿にだけ出す）
// 消す前に「本当に消しますか？」と確かめるので、ブラウザで動かす。
// =============================================

"use client";

import { useTransition } from "react";
import { removePost } from "@/app/posts/actions";

type Props = {
  postId: number;
};

export default function DeletePostButton({ postId }: Props) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    // confirm は、ブラウザの「OK / キャンセル」の窓を出す関数
    if (!window.confirm("この投稿を消しますか？（元に戻せません）")) {
      return;
    }
    startTransition(async () => {
      try {
        await removePost(postId);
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
