// =============================================
// 提案の履歴1件分のカード（履歴の一覧と、ホームの「最近の提案」で使う）
// =============================================

import Link from "next/link";
import { formatJapanTime } from "@/lib/dateFormat";
import type { SavedDiagnosis } from "@/lib/db/diagnoses";
import { extractHashtags } from "@/lib/hashtags";
import { findSpot } from "@/lib/spots";
import DeleteHistoryButton from "./DeleteHistoryButton";

// 2位以下で名前を挙げる観光地の数
const SHOWN_OTHER_COUNT = 2;

type Props = {
  saved: SavedDiagnosis;
  showDelete: boolean; // 消すボタンを出すか（一覧では出す、ホームでは出さない）
};

export default function HistoryCard({ saved, showDelete }: Props) {
  // 観光地の名前（spots.json から消えた観光地は飛ばす）
  const spotNames: string[] = [];
  for (const result of saved.result.results) {
    const spot = findSpot(result.spotId);
    if (spot !== undefined) {
      spotNames.push(spot.name);
    }
  }

  let bestName = "（観光地のデータが見つかりません）";
  if (spotNames.length > 0) {
    bestName = spotNames[0];
  }
  const otherNames = spotNames.slice(1, 1 + SHOWN_OTHER_COUNT);

  // 最後の自由入力に書いたハッシュタグ
  const hashtags = extractHashtags(saved.detailText);

  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs text-slate-500">{formatJapanTime(saved.createdAt)}</p>
        {saved.result.isAIRecommendation && (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">AI</span>
        )}
        {showDelete && (
          <span className="ml-auto">
            <DeleteHistoryButton diagnosisId={saved.id} />
          </span>
        )}
      </div>

      <Link href={`/history/${saved.id}`} className="mt-1 block hover:underline">
        <span className="text-lg font-bold text-slate-900">1位 {bestName}</span>
      </Link>

      {otherNames.length > 0 && <p className="mt-1 text-sm text-slate-600">ほかに: {otherNames.join("、")} など</p>}

      {hashtags.length > 0 && (
        <p className="mt-2 text-sm text-sky-800">
          {hashtags.map((hashtag) => `#${hashtag}`).join(" ")}
        </p>
      )}
    </article>
  );
}
