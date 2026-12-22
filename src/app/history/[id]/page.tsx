// =============================================
// 提案の履歴1件のページ（URL: /history/番号）
// 保存しておいた結果を表示する。AI はもう一度動かさないので、すぐに表示され、何度開いても同じ結果になる。
// =============================================

import { notFound } from "next/navigation";
import ResultView from "@/components/ResultView";
import { toAnswerLines } from "@/lib/answerLines";
import { requireUser } from "@/lib/auth/currentUser";
import { formatJapanTime } from "@/lib/dateFormat";
import { findDiagnosis } from "@/lib/db/diagnoses";
import { buildSpotPostPreviews } from "@/lib/db/spotPostPreviews";
import { getVisitedSpotIds } from "@/lib/db/visits";
import { fromStoredResult } from "@/lib/diagnosisRecord";
import { createResultUrl } from "@/lib/resultUrl";

export default async function HistoryDetailPage(props: PageProps<"/history/[id]">) {
  const user = await requireUser();

  // URL の [id] の部分（Next.js 16 では await が必要）
  const { id } = await props.params;
  const diagnosisId = Number(id);
  if (!Number.isInteger(diagnosisId) || diagnosisId <= 0) {
    notFound(); // 404（見つかりません）のページを出す
  }

  // 自分の履歴だけを探す（他の人の番号を開いても見つからない）
  const saved = findDiagnosis(user.id, diagnosisId);
  if (saved === undefined) {
    notFound();
  }

  const diagnosis = fromStoredResult(saved.result);
  if (diagnosis === null) {
    notFound();
  }

  return (
    <ResultView
      diagnosis={diagnosis}
      visitedSpotIds={getVisitedSpotIds(user.id)}
      spotPosts={buildSpotPostPreviews(diagnosis.results.map((result) => result.spot.id))}
      retryUrl={createResultUrl(saved.answers, saved.detailText, true)}
      savedInfo={{
        savedAtLabel: formatJapanTime(saved.createdAt),
        answerLines: toAnswerLines(saved.answers),
        detailText: saved.detailText,
      }}
    />
  );
}
