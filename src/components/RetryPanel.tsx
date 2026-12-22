// =============================================
// 結果ページの「行ったことある場所を外して、もう一度提案する」欄
//
// 同じ回答のまま、「行ったことある」にした場所を外して診断し直す。
// 新しい結果は、別の履歴として保存される（今見ている結果は、履歴に残る）。
// =============================================

"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { primaryButton } from "./buttonStyles";

type Props = {
  retryUrl: string; // 提案し直すときに開く URL（同じ回答 + 行ったことある場所を外す）
  visitedCount: number; // 今の結果のうち、「行ったことある」にしている場所の数
  isSaving: boolean; // 「行ったことある」の印を保存している途中かどうか
};

export default function RetryPanel({ retryUrl, visitedCount, isSaving }: Props) {
  const router = useRouter();
  // ページを移動している途中かどうか（何度も押されて、診断が重なるのを防ぐ）
  const [isMoving, startMoving] = useTransition();

  // <Link> は、押す前にページを先読みすることがある。
  // このページは開くと診断が始まるので、押したときだけ動くボタンにしている。
  function handleClick() {
    startMoving(() => {
      router.push(retryUrl);
    });
  }

  let description = "上のカードで「行ったことある？」を押して印を付けると、その場所を外して提案し直せます。";
  if (visitedCount > 0) {
    description = `この中の ${visitedCount}か所に行ったことがあるんですね。同じ回答のまま、まだ行ったことのない場所だけで提案し直せます。`;
  }

  let buttonText = "行ったことある場所を外して、もう一度提案する";
  if (isSaving) {
    buttonText = "印を保存しています…";
  }
  if (isMoving) {
    buttonText = "提案し直しています…";
  }

  return (
    <section className="mt-6 rounded-3xl bg-white p-6 text-center shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">行ったことある場所が多かったですか？</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
      {/* 印の保存が終わる前に押すと、その場所が外れないので、保存中は押せないようにする */}
      <button
        type="button"
        onClick={handleClick}
        disabled={visitedCount === 0 || isSaving || isMoving}
        className={`mt-4 ${primaryButton}`}
      >
        {buttonText}
      </button>
    </section>
  );
}
