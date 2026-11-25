// =============================================
// トップページ（URL: /）
// =============================================

import Link from "next/link";
import { primaryButton } from "@/components/buttonStyles";

// export default で公開した関数が、このURLのページとして表示される。
// この関数は「JSX（HTMLのような書き方）を返す関数」＝ React のコンポーネント。
export default function TopPage() {
  return (
    // <main> は、ページの主要な内容を表すタグ
    <main className="min-h-screen bg-slate-100 px-6 py-16">
      <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-sm">
        <p className="mb-2 text-sm font-bold tracking-widest text-emerald-700">TOURISM RECOMMENDER</p>

        <h1 className="text-4xl font-bold text-slate-900">観光地アキネイター</h1>

        <p className="mt-4 leading-7 text-slate-600">
          質問に答えていくと、AI があなたにぴったりの神奈川県の観光地を地図で提案します。
        </p>

        {/* Link は、ページ全体を読み込み直さずに移動できる <a> タグ */}
        <Link href="/diagnosis" className={`mt-8 inline-block ${primaryButton}`}>
          診断を始める
        </Link>
      </div>
    </main>
  );
}
