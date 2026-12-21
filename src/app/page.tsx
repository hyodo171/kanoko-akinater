// =============================================
// ホーム（URL: /）
//
// ログインしているとき: メニュー（診断・提案の履歴・スタンプ帳・みんなの投稿・投稿する）と、最近の提案を出す。
// ログインしていないとき: アプリの説明と、ログイン・新規登録のボタンを出す。
// ログインしたあとはここに戻ってくるので、どの機能へもすぐ移動できる。
// =============================================

import Link from "next/link";
import Character from "@/components/Character";
import { primaryButton, secondaryButton } from "@/components/buttonStyles";
import HistoryCard from "@/components/HistoryCard";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { countDiagnoses, listDiagnoses } from "@/lib/db/diagnoses";

// ホームに出す「最近の提案」の数
const RECENT_COUNT = 3;

// メニューのボタン1つ分
type MenuItem = {
  href: string;
  title: string;
  description: string;
  isMain: boolean; // 一番目立たせるボタンか
};

const menuItems: MenuItem[] = [
  {
    href: "/diagnosis",
    title: "旅行先を診断する",
    description: "質問に答えると、AI があなたに合う神奈川の観光地を地図で提案します。",
    isMain: true,
  },
  {
    href: "/history",
    title: "提案の履歴",
    description: "これまでに提案された旅行先を、もう一度見られます。",
    isMain: false,
  },
  {
    href: "/stamps",
    title: "スタンプ帳",
    description: "提案された場所に行くとスタンプがたまり、称号がもらえます。",
    isMain: false,
  },
  {
    href: "/posts",
    title: "みんなの投稿",
    description: "ほかの人の口コミや、おすすめの場所をタグで探せます。",
    isMain: false,
  },
  {
    href: "/posts/new",
    title: "旅行先を投稿する",
    description: "行ってよかった場所や、アプリにない場所を紹介できます。",
    isMain: false,
  },
];

// メニューのボタンの見た目（一番目立たせるものは緑で、2列ぶんの幅にする）
function menuClass(isMain: boolean): string {
  if (isMain) {
    return "block rounded-2xl bg-emerald-700 p-5 text-white shadow-sm hover:bg-emerald-800 sm:col-span-2";
  }
  return "block rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm hover:border-emerald-600";
}

function menuDescriptionClass(isMain: boolean): string {
  if (isMain) {
    return "mt-1 text-sm leading-6 text-emerald-50";
  }
  return "mt-1 text-sm leading-6 text-slate-600";
}

// ログインしているかを調べるのを待つので、async を付けている。
export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    // relative は「中の absolute の要素は、この main を基準に位置を決める」という指定
    // overflow-hidden は、はみ出した部分を見えなくする指定
    // flex-1 は、ヘッダーの下の残りの高さいっぱいに広げる指定
    <main className="relative flex-1 overflow-hidden bg-slate-100 px-6 py-16">
      {/* relative z-10 で、カードをキャラクターより手前に重ねる */}
      <div className="relative z-10 mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-sm">
        <p className="mb-2 text-sm font-bold tracking-widest text-emerald-700">TOURISM RECOMMENDER</p>

        <h1 className="text-4xl font-bold text-slate-900">観光地アキネイター</h1>

        {/* ---------- ログインしているとき：メニューと最近の提案 ---------- */}
        {user !== null && (
          <>
            <p className="mt-4 leading-7 text-slate-600">{user.username} さん、今日はどうしますか？</p>

            {/* sm（画面の幅が640px以上）では2列に並べる */}
            <nav aria-label="メニュー" className="mt-6 grid gap-3 sm:grid-cols-2">
              {menuItems.map((item) => (
                <Link key={item.href} href={item.href} className={menuClass(item.isMain)}>
                  <span className="text-lg font-bold">{item.title}</span>
                  <p className={menuDescriptionClass(item.isMain)}>{item.description}</p>
                </Link>
              ))}
            </nav>

            <RecentDiagnoses userId={user.id} />
          </>
        )}

        {/* ---------- ログインしていないとき：説明とログインのボタン ---------- */}
        {user === null && (
          <>
            <p className="mt-4 leading-7 text-slate-600">
              質問に答えていくと、AI があなたにぴったりの神奈川県の観光地を地図で提案します。
              提案の履歴を見返したり、みんなの旅行先の投稿を見たりもできます。
            </p>
            <p className="mt-6 text-sm text-slate-600">使うには、ログインが必要です。</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {/* Link は、ページ全体を読み込み直さずに移動できる <a> タグ */}
              <Link href="/login" className={primaryButton}>
                ログイン
              </Link>
              <Link href="/signup" className={secondaryButton}>
                新規登録
              </Link>
            </div>
          </>
        )}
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

// 最近の提案（新しい順に RECENT_COUNT 件）。1件もなければ、診断をすすめる文を出す。
function RecentDiagnoses({ userId }: { userId: number }) {
  const recent = listDiagnoses(userId, RECENT_COUNT);
  const totalCount = countDiagnoses(userId);

  return (
    <section className="mt-8">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">最近の提案</h2>
        {totalCount > RECENT_COUNT && (
          <Link href="/history" className="text-sm font-bold text-emerald-700 underline">
            すべて見る（{totalCount}件）
          </Link>
        )}
      </div>

      {recent.length === 0 && (
        <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          まだ提案はありません。「旅行先を診断する」から始めてみましょう。
        </p>
      )}

      {/* bg-slate-50 の上に白いカードを並べる */}
      {recent.length > 0 && (
        <div className="mt-3 grid gap-3 rounded-2xl bg-slate-50 p-3">
          {recent.map((saved) => (
            <HistoryCard key={saved.id} saved={saved} showDelete={false} />
          ))}
        </div>
      )}
    </section>
  );
}
