// =============================================
// 結果ページの読み込み中の画面
//
// loading.tsx という名前のファイルを置くと、Next.js が自動で
// 「page.tsx の準備ができるまでの間」これを表示してくれる。
// =============================================

import PageContainer from "@/components/PageContainer";

export default function ResultLoading() {
  return (
    <PageContainer>
      <p className="text-sm font-bold tracking-widest text-emerald-700">THINKING</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">AI があなたにぴったりの旅行先を考えています…</h1>
      <p className="mt-3 text-slate-600">回答と補足の文章を読んで、観光地を選んでいます。少しお待ちください。</p>

      {/* 動くバー（animate-pulse で点滅させる） */}
      <div className="mt-8 h-2 animate-pulse rounded-full bg-emerald-200" />
    </PageContainer>
  );
}
