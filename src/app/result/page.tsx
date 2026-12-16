// =============================================
// 結果ページ（URL: /result?history=...&detail=...）
//
// このファイルには "use client" がないので、サーバーで動く。
// URL から回答を読み取り、AI とルールでおすすめを決めてから画面を作る。
// AI の返事を待っている間は、同じフォルダの loading.tsx が表示される。
// =============================================

import Link from "next/link";
import { primaryButton } from "@/components/buttonStyles";
import PageContainer from "@/components/PageContainer";
import ResultView from "@/components/ResultView";
import { requireUser } from "@/lib/auth/currentUser";
import { getVisitedSpotIds } from "@/lib/db/visits";
import { runDiagnosis } from "@/lib/diagnose";
import { parseDetail, parseHistory } from "@/lib/resultUrl";

export default async function ResultPage(props: PageProps<"/result">) {
  // ログインしているかを確かめる（していなければログインページへ移動する）
  const user = await requireUser();

  // URL の「?」より後ろの部分を受け取る（読み込みを待つので await を付ける）
  const searchParams = await props.searchParams;

  const history = parseHistory(searchParams.history);
  const detailText = parseDetail(searchParams.detail);

  // URL に正しい回答が入っていない（直接このページを開いた など）とき
  if (history === null) {
    return (
      <PageContainer>
        <h1 className="text-2xl font-bold text-slate-900">診断がまだ終わっていないようです</h1>
        <p className="mt-3 text-slate-600">質問に答えると、ここにおすすめの旅行先が表示されます。</p>
        <Link href="/diagnosis" className={`mt-8 inline-block ${primaryButton}`}>
          診断を始める
        </Link>
      </PageContainer>
    );
  }

  // AI とルールで診断する（AI の返事を待つので await）
  const diagnosis = await runDiagnosis(history, detailText);

  // その人が「行ったことある」にした観光地（結果のカードに印を付けるため）
  const visitedSpotIds = getVisitedSpotIds(user.id);

  return <ResultView diagnosis={diagnosis} visitedSpotIds={visitedSpotIds} />;
}
