// =============================================
// 投稿ページ（URL: /posts/new）
// =============================================

import PageContainer from "@/components/PageContainer";
import PostForm from "@/components/PostForm";
import { requireUser } from "@/lib/auth/currentUser";
import type { SpotChoice } from "@/lib/placeMatch";
import { spots } from "@/lib/spots";

// ブラウザには、場所の候補を出すのに必要な id・名前・市区町村だけを渡す（説明文などは送らない）
function toSpotChoices(): SpotChoice[] {
  const choices: SpotChoice[] = [];
  for (const spot of spots) {
    choices.push({ id: spot.id, name: spot.name, area: spot.area });
  }
  return choices;
}

export default async function NewPostPage() {
  await requireUser();

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold text-slate-900">旅行先を投稿する</h1>
      <p className="mt-2 text-sm text-slate-600">
        行ってよかった観光地の口コミや、アプリにないおすすめの場所を教えてください。
        場所の名前を打つと、アプリにある近い観光地が候補に出ます。
      </p>

      <PostForm spots={toSpotChoices()} />
    </PageContainer>
  );
}
