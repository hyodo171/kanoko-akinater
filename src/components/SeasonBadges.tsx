// =============================================
// 季節の印（「12月の見ごろ: 紅葉」「冬は休園」など）
// 結果ページの1位の欄と、ランキングのカードの両方で使う。
// =============================================

import type { SeasonInfo } from "@/lib/seasons";

type Props = {
  season: SeasonInfo;
  month: number | null; // 季節を考えた月（考えなかったときは null で、何も出さない）
};

export default function SeasonBadges({ season, month }: Props) {
  if (month === null || (season.highlights.length === 0 && season.closedNote === null)) {
    return null;
  }

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {season.highlights.length > 0 && (
        <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
          {month}月の見ごろ: {season.highlights.join("・")}
        </span>
      )}
      {season.closedNote !== null && (
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
          注意: {season.closedNote}
        </span>
      )}
    </div>
  );
}
