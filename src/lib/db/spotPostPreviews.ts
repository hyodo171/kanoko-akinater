// =============================================
// 結果ページに出す「その観光地へのみんなの投稿」を作る
// =============================================

import "server-only";
import { formatJapanTime } from "@/lib/dateFormat";
import type { SpotPostPreview } from "@/lib/spotPostPreview";
import { listPostsForSpots } from "./posts";
import { getDisplayTitleNames } from "./stamps";

// 1か所につき見せる投稿の数
const PREVIEW_COUNT = 3;

export function buildSpotPostPreviews(spotIds: string[]): SpotPostPreview[] {
  const postsBySpot = listPostsForSpots(spotIds);

  // 投稿した人の称号をまとめて調べる
  const userIds: number[] = [];
  for (const posts of postsBySpot.values()) {
    for (const post of posts) {
      userIds.push(post.userId);
    }
  }
  const titleNames = getDisplayTitleNames(userIds);

  const previews: SpotPostPreview[] = [];
  for (const spotId of spotIds) {
    const posts = postsBySpot.get(spotId) ?? [];
    previews.push({
      spotId,
      totalCount: posts.length,
      posts: posts.slice(0, PREVIEW_COUNT).map((post) => ({
        id: post.id,
        username: post.username,
        titleName: titleNames.get(post.userId) ?? null,
        body: post.body,
        createdAtLabel: formatJapanTime(post.createdAt),
      })),
    });
  }
  return previews;
}
