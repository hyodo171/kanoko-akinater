// =============================================
// 投稿1件分のカード
// =============================================

import Image from "next/image";
import Link from "next/link";
import { formatJapanTime } from "@/lib/dateFormat";
import type { Post } from "@/lib/db/posts";
import { findSpot } from "@/lib/spots";
import { getTagLabel } from "@/lib/tags";
import DeletePostButton from "./DeletePostButton";

type Props = {
  post: Post;
  canDelete: boolean; // 自分の投稿なら true（消すボタンを出す）
  titleName: string | null; // 投稿した人が名前の横に付けている称号（なければ null）
};

export default function PostCard({ post, canDelete, titleName }: Props) {
  // 見出しに出す場所の名前と、種類の印
  let title = post.placeName ?? "";
  let area = post.placeArea ?? "";
  let kindLabel = "新しい場所";
  let kindClass = "bg-amber-50 text-amber-800";
  if (post.spotId !== null) {
    const spot = findSpot(post.spotId);
    title = spot?.name ?? post.spotId; // データから消えた観光地なら id のまま出す
    area = spot?.area ?? "";
    kindLabel = "口コミ";
    kindClass = "bg-emerald-50 text-emerald-800";
  }

  return (
    // id を付けておくと、/posts#post-12 のような URL でこの投稿の場所まで移動できる
    <article id={`post-${post.id}`} className="scroll-mt-4 rounded-3xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${kindClass}`}>{kindLabel}</span>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {area !== "" && <span className="text-sm text-slate-500">{area}</span>}
      </div>

      <p className="mt-1 text-xs text-slate-500">
        {titleName !== null && (
          <span className="mr-1 rounded-full bg-violet-50 px-2 py-0.5 font-bold text-violet-700">{titleName}</span>
        )}
        {post.username} さん・{formatJapanTime(post.createdAt)}
      </p>

      {/* 画像は /uploads/ファイル名 から読む（ログインしている人だけが見られる） */}
      {post.imageFile !== null && (
        <Image
          src={`/uploads/${post.imageFile}`}
          alt={`${title}の写真`}
          width={800}
          height={600}
          unoptimized // 自分のサーバーの画像をそのまま表示する（変換しない）
          className="mt-4 max-h-96 w-full rounded-2xl bg-slate-100 object-cover"
        />
      )}

      {/* whitespace-pre-wrap は、本文の改行をそのまま表示する指定 */}
      <p className="mt-4 whitespace-pre-wrap leading-7 text-slate-700">{post.body}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {post.tags.map((tag) => (
          <Link
            key={tag}
            href={`/posts?tag=${tag}`}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
          >
            #{getTagLabel(tag)}
          </Link>
        ))}
        {canDelete && (
          <span className="ml-auto">
            <DeletePostButton postId={post.id} />
          </span>
        )}
      </div>
    </article>
  );
}
