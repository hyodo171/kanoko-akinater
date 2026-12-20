// =============================================
// トップページ（URL: /）
// =============================================

import Link from "next/link";
import Character from "@/components/Character";
import { primaryButton } from "@/components/buttonStyles";

// export default で公開した関数が、このURLのページとして表示される。
// この関数は「JSX（HTMLのような書き方）を返す関数」＝ React のコンポーネント。
export default function TopPage() {
  return (
    // <main> は、ページの主要な内容を表すタグ
    // relative は「中の absolute の要素は、この main を基準に位置を決める」という指定
    // overflow-hidden は、はみ出した部分を見えなくする指定
    <main className="relative min-h-screen overflow-hidden bg-slate-100 px-6 py-16">
      {/* relative z-10 で、カードをキャラクターより手前に重ねる */}
      <div className="relative z-10 mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-sm">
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

      {/*
        キャラクター。画面の幅によって置き方を変える。
        - スマホなど（lg より狭い）: カードの下に、高さ 16rem で並べる
          （w-auto は「高さに合わせて、幅は画像の縦横の比率どおりに決める」という指定）
        - lg（画面の幅が1024px以上）: 画面の左下に固定して、幅を画面の幅の24%にする
          （absolute bottom-0 left-0 で、main の左下の角にぴったり付ける）
          （h-auto は「幅に合わせて、高さは画像の縦横の比率どおりに決める」という指定）
        画像がほぼ正方形なので、パソコンでは幅で大きさを決めると、カードと重なりすぎない。
      */}
      <Character className="mt-8 block h-64 w-auto lg:absolute lg:bottom-0 lg:left-0 lg:mt-0 lg:h-auto lg:w-[24vw]" />
    </main>
  );
}
