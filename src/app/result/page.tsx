// =============================================
// 結果ページ（URL: /result?history=...&detail=...）
//
// このファイルには "use client" がないので、サーバーで動く。
// URL から回答を読み取り、AI とルールでおすすめを決める。
// AI の返事を待っている間は、同じフォルダの loading.tsx が表示される。
//
// 決まった結果は「提案の履歴」に保存して、履歴のページ（/history/番号）へ移動する。
// 移動しておくと、ページを再読み込みしても AI がもう一度動かず、同じ結果が何度も保存されることもない。
// =============================================

import Link from "next/link";
import { redirect } from "next/navigation";
import { primaryButton } from "@/components/buttonStyles";
import PageContainer from "@/components/PageContainer";
import ResultView from "@/components/ResultView";
import { requireUser } from "@/lib/auth/currentUser";
import { getJapanMonth } from "@/lib/dateFormat";
import { saveDiagnosis } from "@/lib/db/diagnoses";
import { listPostsForSearch } from "@/lib/db/posts";
import { buildSpotPostPreviews } from "@/lib/db/spotPostPreviews";
import { getVisitedSpotIds } from "@/lib/db/visits";
import { runDiagnosis } from "@/lib/diagnose";
import { toStoredResult } from "@/lib/diagnosisRecord";
import { createResultUrl, parseDetail, parseExcludeVisited, parseHistory } from "@/lib/resultUrl";

export default async function ResultPage(props: PageProps<"/result">) {
  // ログインしているかを確かめる（していなければログインページへ移動する）
  const user = await requireUser();

  // URL の「?」より後ろの部分を受け取る（読み込みを待つので await を付ける）
  const searchParams = await props.searchParams;

  const history = parseHistory(searchParams.history);
  const detailText = parseDetail(searchParams.detail);
  const excludeVisited = parseExcludeVisited(searchParams.exclude);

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

  // その人が「行ったことある」にした観光地（外す条件と、結果のカードの印に使う）
  const visitedSpotIds = getVisitedSpotIds(user.id);

  // 診断の条件を集める
  //  - 季節: 今の月（日本時間）
  //  - 外す観光地: 「行ったことある場所を外す」を選んだときだけ
  //  - みんなの投稿: ハッシュタグ検索に使う
  let excludedSpotIds: string[] = [];
  if (excludeVisited) {
    excludedSpotIds = visitedSpotIds;
  }
  const postsForSearch = listPostsForSearch();

  // AI とルールで診断する（AI の返事を待つので await）
  const diagnosis = await runDiagnosis(history, detailText, {
    month: getJapanMonth(),
    excludedSpotIds,
    spotPosts: postsForSearch.spotPosts,
    placePosts: postsForSearch.placePosts,
  });

  // 提案の履歴に保存する
  let savedId: number | null = null;
  try {
    savedId = saveDiagnosis(user.id, history, detailText, toStoredResult(diagnosis));
  } catch (error) {
    // 保存できなくても、結果はそのまま見せる（下へ進む）
    console.error(error);
  }

  // 保存できたら、履歴のページへ移動する（redirect は try の外で使う）
  if (savedId !== null) {
    redirect(`/history/${savedId}`);
  }

  // 保存できなかったときは、ここで結果を表示する
  const spotPosts = buildSpotPostPreviews(diagnosis.results.map((result) => result.spot.id));
  return (
    <ResultView
      diagnosis={diagnosis}
      visitedSpotIds={visitedSpotIds}
      spotPosts={spotPosts}
      retryUrl={createResultUrl(history, detailText, true)}
    />
  );
}
