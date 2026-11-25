// =============================================
// 灰色の背景 + 白いカード の共通レイアウト
// =============================================

import type { ReactNode } from "react";

type Props = {
  children: ReactNode; // カードの中に表示するもの
};

export default function PageContainer({ children }: Props) {
  return (
    <main className="min-h-screen bg-slate-100 px-6 py-16">
      <div className="mx-auto max-w-2xl rounded-3xl bg-white p-8 shadow-sm">{children}</div>
    </main>
  );
}
