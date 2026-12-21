// =============================================
// 投稿ページ（URL: /posts/new）
// =============================================

import PageContainer from "@/components/PageContainer";
import PostForm from "@/components/PostForm";
import type { SpotOptionGroup } from "@/components/PostForm";
import { requireUser } from "@/lib/auth/currentUser";
import { spots } from "@/lib/spots";

// 観光地を地域ごとにまとめる（spots.json の並び順のまま）
// ブラウザには、選択肢に必要な id・名前・市区町村だけを渡す（説明文などは送らない）
function groupSpotsByRegion(): SpotOptionGroup[] {
  const groups: SpotOptionGroup[] = [];
  for (const spot of spots) {
    let group = groups.find((g) => g.regionLabel === spot.regionLabel);
    if (group === undefined) {
      group = { regionLabel: spot.regionLabel, spots: [] };
      groups.push(group);
    }
    group.spots.push({ id: spot.id, name: spot.name, area: spot.area });
  }
  return groups;
}

export default async function NewPostPage() {
  await requireUser();

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold text-slate-900">旅行先を投稿する</h1>
      <p className="mt-2 text-sm text-slate-600">
        行ってよかった観光地の口コミや、アプリにないおすすめの場所を教えてください。
        場所は名前を書くだけで、アプリにある観光地かどうかを自動で仕分けます。
      </p>

      <PostForm spotGroups={groupSpotsByRegion()} />
    </PageContainer>
  );
}
