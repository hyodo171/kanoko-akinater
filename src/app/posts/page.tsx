// =============================================
// みんなの投稿ページ（URL: /posts または /posts?tag=sea または /posts?spot=hasedera）
// ?tag= を付けると、そのタグが付いた投稿だけを表示する。
// ?spot= を付けると、その観光地への口コミだけを表示する（結果ページから来るとき）。
// =============================================

import Link from "next/link";
import { primaryButton } from "@/components/buttonStyles";
import PostCard from "@/components/PostCard";
import { requireUser } from "@/lib/auth/currentUser";
import { listPosts } from "@/lib/db/posts";
import { getDisplayTitleNames } from "@/lib/db/stamps";
import { findSpot } from "@/lib/spots";
import { getTagLabel, TagKeySchema, tagList } from "@/lib/tags";
import type { TagKey } from "@/lib/tags";

// タグのボタンの見た目（選ばれているものは緑）
function tagButtonClass(isSelected: boolean): string {
  if (isSelected) {
    return "rounded-full bg-emerald-700 px-3 py-1 text-sm font-bold text-white";
  }
  return "rounded-full border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-50";
}

export default async function PostsPage(props: PageProps<"/posts">) {
  const user = await requireUser();
  const searchParams = await props.searchParams;

  // URL のタグを確かめる（12個のタグ以外なら、絞り込まない）
  let selectedTag: TagKey | null = null;
  const checkedTag = TagKeySchema.safeParse(searchParams.tag);
  if (checkedTag.success) {
    selectedTag = checkedTag.data;
  }

  // URL の観光地を確かめる（spots.json にない id なら、絞り込まない）
  let selectedSpotId: string | null = null;
  let selectedSpotName = "";
  if (typeof searchParams.spot === "string") {
    const spot = findSpot(searchParams.spot);
    if (spot !== undefined) {
      selectedSpotId = spot.id;
      selectedSpotName = spot.name;
    }
  }

  const posts = listPosts({ tag: selectedTag, spotId: selectedSpotId });

  // 投稿した人が付けている称号（名前の横に出す）
  const titleNames = getDisplayTitleNames(posts.map((post) => post.userId));

  // 「何も見つからない」ときの文
  let emptyMessage = "まだ投稿がありません。最初の投稿をしてみましょう。";
  if (selectedSpotId !== null) {
    emptyMessage = `「${selectedSpotName}」の投稿はまだありません。`;
  } else if (selectedTag !== null) {
    emptyMessage = `「#${getTagLabel(selectedTag)}」の投稿はまだありません。`;
  }

  return (
    <main className="flex-1 bg-slate-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold text-slate-900">みんなの投稿</h1>
          <Link href="/posts/new" className={primaryButton}>
            投稿する
          </Link>
        </div>

        {/* タグで探す */}
        <nav aria-label="タグで探す" className="mt-6 flex flex-wrap gap-2">
          <Link href="/posts" className={tagButtonClass(selectedTag === null)}>
            すべて
          </Link>
          {tagList.map((tag) => (
            <Link key={tag.key} href={`/posts?tag=${tag.key}`} className={tagButtonClass(selectedTag === tag.key)}>
              #{tag.label}
            </Link>
          ))}
        </nav>

        {/* 観光地で絞り込んでいるとき */}
        {selectedSpotId !== null && (
          <p className="mt-4 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-900">
            「<span className="font-bold">{selectedSpotName}</span>」の口コミだけを表示しています。{" "}
            <Link href="/posts" className="font-bold underline">
              すべての投稿を見る
            </Link>
          </p>
        )}

        {/* 投稿の一覧 */}
        <div className="mt-6 grid gap-4">
          {posts.length === 0 && (
            <p className="rounded-3xl bg-white p-8 text-center text-slate-600 shadow-sm">
              {emptyMessage}
            </p>
          )}
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              canDelete={post.userId === user.id}
              titleName={titleNames.get(post.userId) ?? null}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
