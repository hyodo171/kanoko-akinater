// =============================================
// ランキングの1件分のカード
// =============================================

import type { RankedSpot } from "@/lib/recommend";
import { getBudgetLabel } from "@/lib/spots";
import HashtagMatchList from "./HashtagMatchList";

type Props = {
  result: RankedSpot; // 表示する結果
  rank: number; // 順位（1から）
  isSelected: boolean; // 選ばれているかどうか
  onClick: () => void; // クリックされたときに呼ぶ関数
};

export default function RankingCard({ result, rank, isSelected, onClick }: Props) {
  const spot = result.spot;

  // 選ばれているカードは緑の枠にする
  let borderClass = "border-transparent hover:border-slate-300";
  if (isSelected) {
    borderClass = "border-emerald-600 ring-2 ring-emerald-100";
  }

  // 1位だけ順位の丸をオレンジにする（地図のピンと同じ色）
  let rankColorClass = "bg-emerald-700";
  if (rank === 1) {
    rankColorClass = "bg-amber-700";
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border bg-white p-4 text-left shadow-sm ${borderClass}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${rankColorClass}`}
        >
          {rank}
        </span>
        <div className="flex-1">
          <p className="font-bold text-slate-900">{spot.name}</p>
          <p className="text-xs text-slate-500">
            {spot.area}・{spot.genreLabel}・費用 {getBudgetLabel(spot.budget)}
          </p>
        </div>
        <span className="text-sm font-bold text-emerald-700">{result.matchPercent}%</span>
      </div>

      <p className="mt-2 text-sm leading-6 text-slate-600">{spot.summary}</p>

      {/* AI が書いたおすすめの理由があるときだけ表示する */}
      {result.reason !== "" && (
        <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-sm leading-6 text-emerald-900">{result.reason}</p>
      )}

      {/* ハッシュタグが見つかったときは、どの文で見つかったかを表示する */}
      <HashtagMatchList matches={result.hashtagMatches} />
    </button>
  );
}
