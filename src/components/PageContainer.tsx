// =============================================
// 灰色の背景 + 白いカード の共通レイアウト
// =============================================

import type { ReactNode } from "react";

type Props = {
  children: ReactNode; // カードの中に表示するもの
  wide?: boolean; // true ならカードの幅を広げる（キャラクターを横に並べる質問ページで使う）
};

export default function PageContainer({ children, wide }: Props) {
  // カードの最大の幅。普段は max-w-2xl（約670px）、広げるときは max-w-4xl（約900px）
  let widthClass = "max-w-2xl";
  if (wide === true) {
    widthClass = "max-w-4xl";
  }

  return (
    <main className="min-h-screen bg-slate-100 px-6 py-16">
      <div className={`mx-auto ${widthClass} rounded-3xl bg-white p-8 shadow-sm`}>{children}</div>
    </main>
  );
}
