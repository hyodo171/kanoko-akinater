// =============================================
// 「投稿しました」の画面（URL: /posts/done/番号）
// 投稿フォームを送ったあとに、ここへ移動してくる。
// 投稿した内容をもう一度見せて、次にどこへ行くかを選んでもらう。
// =============================================

import Link from "next/link";
import { notFound } from "next/navigation";
import { primaryButton, secondaryButton } from "@/components/buttonStyles";
import Character from "@/components/Character";
import PostCard from "@/components/PostCard";
import { requireUser } from "@/lib/auth/currentUser";
import { findOwnPost } from "@/lib/db/posts";
import { getDisplayTitleName } from "@/lib/db/stamps";
import { findSpot } from "@/lib/spots";

export default async function PostDonePage(props: PageProps<"/posts/done/[id]">) {
  const user = await requireUser();

  // URL の [id] の部分（Next.js 16 では await が必要）
  const { id } = await props.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    notFound(); // 404（見つかりません）のページを出す
  }

  // 自分の投稿だけを探す（他の人の投稿の番号を開いても見つからない）
  const post = findOwnPost(user.id, postId);
  if (post === undefined) {
    notFound();
  }

  // どこの投稿として載せたか（場所の名前から自動で仕分けたので、利用者に伝える）
  // 既存の観光地への口コミなら、その観光地の口コミ一覧へのボタンも出す
  let spotName = "";
  let placeMessage = `アプリにない新しい場所「${post.placeName ?? ""}」の紹介として載せました。`;
  if (post.spotId !== null) {
    spotName = findSpot(post.spotId)?.name ?? "";
    placeMessage = `アプリの観光地「${spotName}」の口コミとして載せました。`;
  }

  return (
    <main className="flex-1 bg-slate-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        {/* お礼のメッセージ（キャラクターと一緒に） */}
        <section className="flex flex-col items-center gap-4 rounded-3xl bg-white p-8 text-center shadow-sm sm:flex-row sm:text-left">
          <Character className="h-40 w-auto shrink-0" />
          <div>
            <p className="text-sm font-bold text-emerald-700">投稿が完了しました</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">投稿しました！</h1>
            <p className="mt-3 text-slate-600">
              教えてくれてありがとうございます。
              <br />
              投稿は「みんなの投稿」に載り、ほかの人の診断のハッシュタグ検索にも使われます。
            </p>
            <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-900">
              {placeMessage}
            </p>
          </div>
        </section>

        {/* 投稿した内容（消すボタンは出さない。消すときは、みんなの投稿のページから） */}
        <h2 className="mt-8 text-lg font-bold text-slate-900">投稿した内容</h2>
        <p className="mt-1 text-xs text-slate-500">
          場所がまちがっていたときは、「みんなの投稿」でこの投稿を消して、もう一度投稿してください。
        </p>
        <div className="mt-3">
          <PostCard post={post} canDelete={false} titleName={getDisplayTitleName(user.id)} />
        </div>

        {/* 次にどこへ行くか */}
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {/* #post-番号 を付けると、一覧の中のこの投稿の場所まで移動する */}
          <Link href={`/posts#post-${post.id}`} className={primaryButton}>
            みんなの投稿で見る
          </Link>
          {post.spotId !== null && spotName !== "" && (
            <Link href={`/posts?spot=${post.spotId}`} className={secondaryButton}>
              「{spotName}」の口コミを見る
            </Link>
          )}
          <Link href="/posts/new" className={secondaryButton}>
            もう1件投稿する
          </Link>
          <Link href="/" className={secondaryButton}>
            ホームへ
          </Link>
        </div>
      </div>
    </main>
  );
}
