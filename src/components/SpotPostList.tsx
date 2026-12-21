// =============================================
// 結果ページの1位の欄に出す「この場所へのみんなの投稿」
// =============================================

import Link from "next/link";
import type { SpotPostPreview } from "@/lib/spotPostPreview";

type Props = {
  preview: SpotPostPreview | undefined; // 投稿がまだ1件もなければ undefined のこともある
};

export default function SpotPostList({ preview }: Props) {
  // 投稿がまだないとき
  if (preview === undefined || preview.totalCount === 0) {
    return (
      <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
        <p className="font-bold text-slate-700">みんなの投稿</p>
        <p className="mt-1">
          まだ投稿がありません。行ってみたら、
          <Link href="/posts/new" className="font-bold text-emerald-700 underline">
            感想を投稿
          </Link>
          してみましょう。
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-700">みんなの投稿（{preview.totalCount}件）</p>
      <ul className="mt-2 space-y-2">
        {preview.posts.map((post) => (
          <li key={post.id} className="rounded-xl bg-white p-3 text-sm shadow-sm">
            <p className="text-xs text-slate-500">
              {post.titleName !== null && (
                <span className="mr-1 rounded-full bg-violet-50 px-2 py-0.5 font-bold text-violet-700">
                  {post.titleName}
                </span>
              )}
              {post.username} さん・{post.createdAtLabel}
            </p>
            {/* line-clamp-3 は「3行より長ければ、…で省略する」という指定 */}
            <p className="mt-1 line-clamp-3 whitespace-pre-wrap leading-6 text-slate-700">{post.body}</p>
          </li>
        ))}
      </ul>
      <Link
        href={`/posts?spot=${preview.spotId}`}
        className="mt-2 inline-block text-sm font-bold text-emerald-700 underline"
      >
        この場所の投稿をすべて見る
      </Link>
    </div>
  );
}
