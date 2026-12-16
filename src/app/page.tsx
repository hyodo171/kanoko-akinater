// =============================================
// トップページ（URL: /）
// ログインしていなくても見られる。ログインしているかどうかで、出すボタンを変える。
// =============================================

import Link from "next/link";
import { primaryButton, secondaryButton } from "@/components/buttonStyles";
import { getCurrentUser } from "@/lib/auth/currentUser";

// export default で公開した関数が、このURLのページとして表示される。
// この関数は「JSX（HTMLのような書き方）を返す関数」＝ React のコンポーネント。
// ログインしているかを調べるのを待つので、async を付けている。
export default async function TopPage() {
  const user = await getCurrentUser();

  return (
    // <main> は、ページの主要な内容を表すタグ
    <main className="flex-1 bg-slate-100 px-6 py-16">
      <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-sm">
        <p className="mb-2 text-sm font-bold tracking-widest text-emerald-700">TOURISM RECOMMENDER</p>

        <h1 className="text-4xl font-bold text-slate-900">観光地アキネイター</h1>

        <p className="mt-4 leading-7 text-slate-600">
          質問に答えていくと、AI があなたにぴったりの神奈川県の観光地を地図で提案します。
        </p>

        {/* ログインしているとき：診断と投稿へのボタン */}
        {user !== null && (
          <div className="mt-8 flex flex-wrap gap-3">
            {/* Link は、ページ全体を読み込み直さずに移動できる <a> タグ */}
            <Link href="/diagnosis" className={primaryButton}>
              診断を始める
            </Link>
            <Link href="/posts" className={secondaryButton}>
              みんなの投稿を見る
            </Link>
          </div>
        )}

        {/* ログインしていないとき：ログインと新規登録へのボタン */}
        {user === null && (
          <>
            <p className="mt-6 text-sm text-slate-600">診断や投稿をするには、ログインが必要です。</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/login?next=/diagnosis" className={primaryButton}>
                ログインして始める
              </Link>
              <Link href="/signup?next=/diagnosis" className={secondaryButton}>
                新規登録
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
