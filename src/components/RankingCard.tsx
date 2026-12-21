// =============================================
// ランキングの1件分のカード
//
// 上の部分（クリックすると地図で選ぶ）と、下の「行ったことある」ボタンの2つに分かれている。
// （ボタンの中にボタンは入れられないので、カード全体は <div> にしている）
// =============================================

import type { RankedSpot } from "@/lib/recommend";
import { getBudgetLabel } from "@/lib/spots";
import HashtagMatchList from "./HashtagMatchList";

type Props = {
  result: RankedSpot; // 表示する結果
  rank: number; // 順位（1から）
  isSelected: boolean; // 選ばれているかどうか
  isVisited: boolean; // 「行ったことある」にしているかどうか
  onClick: () => void; // カードがクリックされたときに呼ぶ関数
  onToggleVisited: () => void; // 「行ったことある」ボタンが押されたときに呼ぶ関数
};

export default function RankingCard({ result, rank, isSelected, isVisited, onClick, onToggleVisited }: Props) {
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

  // 「行ったことある」ボタンの見た目と文字
  let visitedButtonClass = "border-slate-300 bg-white text-slate-600 hover:bg-slate-50";
  let visitedButtonText = "行ったことある？";
  if (isVisited) {
    visitedButtonClass = "border-sky-600 bg-sky-50 text-sky-800 hover:bg-sky-100";
    visitedButtonText = "✓ 行ったことある";
  }

  return (
    <div className={`rounded-2xl border bg-white shadow-sm ${borderClass}`}>
      <button type="button" onClick={onClick} className="w-full p-4 pb-2 text-left">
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

      <div className="px-4 pb-4">
        {/* aria-pressed は「押された状態かどうか」を、画面読み上げソフトに伝える */}
        <button
          type="button"
          onClick={onToggleVisited}
          aria-pressed={isVisited}
          className={`rounded-full border px-3 py-1 text-xs font-bold ${visitedButtonClass}`}
        >
          {visitedButtonText}
        </button>
      </div>
    </div>
  );
}
