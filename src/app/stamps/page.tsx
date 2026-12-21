// =============================================
// スタンプ帳（URL: /stamps）
//
// - スタンプ: 提案された観光地に「行ったことある」を付けると押される
// - 称号:     スタンプの数・エリアごとのスタンプの数で手に入り、1つ選んで投稿の名前の横に付けられる
// - 行ったことある場所: 「行ったことある」にした場所の一覧（提案されていない場所も含む）
// =============================================

import Link from "next/link";
import { primaryButton } from "@/components/buttonStyles";
import RemoveVisitButton from "@/components/RemoveVisitButton";
import { requireUser } from "@/lib/auth/currentUser";
import { formatJapanTime } from "@/lib/dateFormat";
import { getSelectedTitleId, listStampSlots } from "@/lib/db/stamps";
import { getVisitedSpotIds } from "@/lib/db/visits";
import { findSpot } from "@/lib/spots";
import type { Spot } from "@/lib/spots";
import { getEarnedTitleIds, getNextCountTitle, titles } from "@/lib/titles";
import { selectTitle } from "./actions";

// 行ったことある場所を、エリアごとにまとめる（エリアは最初に出てきた順）
function groupByRegion(visitedSpots: Spot[]): { label: string; spots: Spot[] }[] {
  const groups: { region: string; label: string; spots: Spot[] }[] = [];
  for (const spot of visitedSpots) {
    let group = groups.find((item) => item.region === spot.region);
    if (group === undefined) {
      group = { region: spot.region, label: spot.regionLabel, spots: [] };
      groups.push(group);
    }
    group.spots.push(spot);
  }
  return groups;
}

export default async function StampsPage() {
  const user = await requireUser();

  // スタンプ帳のマス（提案された観光地）と、押されたスタンプ
  const slots = listStampSlots(user.id);
  const stampedSpots: Spot[] = [];
  for (const slot of slots) {
    if (slot.visitedAt !== null) {
      stampedSpots.push(slot.spot);
    }
  }
  const stampCount = stampedSpots.length;

  // 称号
  const earnedIds = getEarnedTitleIds(stampedSpots);
  const selectedTitleId = getSelectedTitleId(user.id);
  const nextTitle = getNextCountTitle(stampCount);

  // 次の称号までの進み具合（%）
  let progressPercent = 100;
  if (nextTitle !== null) {
    progressPercent = Math.round((stampCount / nextTitle.count) * 100);
  }

  // 行ったことある場所（提案されていない場所も含む）
  const visitedSpots: Spot[] = [];
  for (const spotId of getVisitedSpotIds(user.id)) {
    const spot = findSpot(spotId);
    if (spot !== undefined) {
      visitedSpots.push(spot);
    }
  }
  const stampedIds = stampedSpots.map((spot) => spot.id);

  return (
    <main className="flex-1 bg-slate-100 px-4 py-10 sm:px-6">
      <div className="mx-auto grid max-w-3xl gap-6">
        <h1 className="text-3xl font-bold text-slate-900">スタンプ帳</h1>

        {/* ---------- 進み具合 ---------- */}
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-600">
            提案された場所に行って「行ったことある」を付けると、スタンプがもらえます。
          </p>
          <p className="mt-3 text-4xl font-bold text-violet-700">
            {stampCount}
            <span className="ml-1 text-base text-slate-600">個 / 提案された場所 {slots.length}か所</span>
          </p>

          {/* 次の称号までのバー */}
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-violet-600" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {nextTitle !== null
              ? `あと ${nextTitle.count - stampCount}個で、称号「${nextTitle.name}」`
              : "数の称号はすべて手に入れました！"}
          </p>
        </section>

        {/* ---------- 称号 ---------- */}
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">称号</h2>
          <p className="mt-1 text-sm text-slate-600">手に入れた称号を1つ選ぶと、投稿の名前の横に表示されます。</p>

          {/* ボタンに name と value を付けると、押したボタンの value がフォームと一緒に送られる */}
          <form action={selectTitle} className="mt-4 grid gap-2 sm:grid-cols-2">
            {titles.map((title) => {
              const isEarned = earnedIds.includes(title.id);
              const isSelected = selectedTitleId === title.id;

              if (!isEarned) {
                return (
                  <div key={title.id} className="rounded-xl border border-dashed border-slate-300 p-3 text-slate-400">
                    <p className="font-bold">？？？</p>
                    <p className="text-xs">{title.condition}</p>
                  </div>
                );
              }

              return (
                <div
                  key={title.id}
                  className={`flex items-center gap-2 rounded-xl border p-3 ${
                    isSelected ? "border-violet-600 bg-violet-50" : "border-slate-200"
                  }`}
                >
                  <div className="flex-1">
                    <p className="font-bold text-violet-800">{title.name}</p>
                    <p className="text-xs text-slate-500">{title.condition}</p>
                  </div>
                  {isSelected ? (
                    <span className="text-xs font-bold text-violet-700">付けています</span>
                  ) : (
                    <button
                      type="submit"
                      name="titleId"
                      value={title.id}
                      className="rounded-full border border-violet-600 px-3 py-1 text-xs font-bold text-violet-700 hover:bg-violet-50"
                    >
                      付ける
                    </button>
                  )}
                </div>
              );
            })}
            {selectedTitleId !== null && (
              <button type="submit" name="titleId" value="" className="text-left text-sm text-slate-500 underline">
                称号を外す
              </button>
            )}
          </form>
        </section>

        {/* ---------- スタンプ（提案された場所） ---------- */}
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">スタンプ</h2>
          {slots.length === 0 && (
            <div className="mt-3 text-sm text-slate-600">
              <p>まだ提案された場所がありません。診断をすると、ここにマスが増えます。</p>
              <Link href="/diagnosis" className={`mt-4 inline-block ${primaryButton}`}>
                診断する
              </Link>
            </div>
          )}
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {slots.map((slot) => (
              <li
                key={slot.spot.id}
                className={`rounded-2xl border-2 p-3 text-center ${
                  slot.visitedAt !== null ? "border-violet-500 bg-violet-50" : "border-dashed border-slate-300"
                }`}
              >
                {/* スタンプの丸（押されていれば「済」） */}
                <span
                  className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold ${
                    slot.visitedAt !== null ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {slot.visitedAt !== null ? "済" : "?"}
                </span>
                <p className="mt-2 text-sm font-bold text-slate-900">{slot.spot.name}</p>
                <p className="text-xs text-slate-500">
                  {slot.visitedAt !== null ? formatJapanTime(slot.visitedAt) : `${slot.spot.regionLabel}エリア`}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- 行ったことある場所 ---------- */}
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">行ったことある場所（{visitedSpots.length}か所）</h2>
          <p className="mt-1 text-sm text-slate-600">
            結果ページで「行ったことある」を付けた場所です。提案されていない場所は、提案されるとスタンプになります。
          </p>
          {visitedSpots.length === 0 && <p className="mt-3 text-sm text-slate-500">まだありません。</p>}
          <div className="mt-4 grid gap-4">
            {groupByRegion(visitedSpots).map((group) => (
              <div key={group.label}>
                <p className="text-sm font-bold text-slate-700">{group.label}エリア</p>
                <ul className="mt-1 divide-y divide-slate-100">
                  {group.spots.map((spot) => (
                    <li key={spot.id} className="flex items-center gap-2 py-2 text-sm">
                      <span className="flex-1 text-slate-900">
                        {spot.name}
                        {stampedIds.includes(spot.id) && (
                          <span className="ml-2 rounded-full bg-violet-50 px-2 py-0.5 text-xs font-bold text-violet-700">
                            スタンプ
                          </span>
                        )}
                      </span>
                      <RemoveVisitButton spotId={spot.id} spotName={spot.name} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
