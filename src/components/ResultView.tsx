// =============================================
// 結果の画面（AI の説明 + 地図 + ランキング）
// =============================================

// 一覧をクリックすると地図が動く（state を使う）ので、ブラウザで動かす指定をする
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { setVisited } from "@/app/result/actions";
import type { DiagnosisResult } from "@/lib/diagnose";
import type { HashtagSummary } from "@/lib/hashtags";
import { getBudgetLabel } from "@/lib/spots";
import { tagList } from "@/lib/tags";
import type { TagWeights } from "@/lib/tags";
import { primaryButton, secondaryButton } from "./buttonStyles";
import HashtagMatchList from "./HashtagMatchList";
import RankingCard from "./RankingCard";

// 地図はブラウザの中でしか動かないので、サーバーでは作らない（ssr: false）
const SpotMap = dynamic(() => import("./SpotMap"), {
  ssr: false,
  loading: () => <p className="p-6 text-slate-500">地図を読み込み中…</p>,
});

// 提案の履歴から開いたときに、上に出す情報
export type SavedInfo = {
  savedAtLabel: string; // 提案した日時（例: "2026/12/21 14:30"）
  answerLines: { question: string; answer: string; note: string }[]; // そのときの回答
  detailText: string; // そのときの最後の自由入力
};

type Props = {
  diagnosis: DiagnosisResult; // 診断結果
  visitedSpotIds: string[]; // 「行ったことある」にしている観光地の id（ページを開いた時点のもの）
  savedInfo?: SavedInfo; // 履歴から開いたときだけ渡す（? は「渡さなくてもよい」という意味）
};

// 文章から読み取った重みを「海 +2」のような文字の配列にする（0 は省く）
function describeTextWeights(weights: TagWeights): string[] {
  const labels: string[] = [];
  for (const tag of tagList) {
    const value = weights[tag.key] ?? 0;
    if (value > 0) {
      labels.push(`${tag.label} +${value}`);
    }
    if (value < 0) {
      labels.push(`${tag.label} ${value}`);
    }
  }
  return labels;
}

// ハッシュタグ検索の結果を、1行の文にする
// 例: 「長谷寺、明月院、鎌倉大仏（高徳院） など 5か所で見つかりました」
// 見つからなかったときは「当てはまる観光地は見つかりませんでした」
const MAX_SHOWN_NAMES = 3; // 名前を挙げる観光地の最大の数

function describeHashtagSummary(summary: HashtagSummary): string {
  const count = summary.spotNames.length;
  if (count === 0) {
    return "当てはまる観光地は見つかりませんでした";
  }

  const shownNames = summary.spotNames.slice(0, MAX_SHOWN_NAMES).join("、");
  if (count > MAX_SHOWN_NAMES) {
    return `${shownNames} など ${count}か所で見つかりました`;
  }
  return `${shownNames} で見つかりました`;
}

export default function ResultView({ diagnosis, visitedSpotIds, savedInfo }: Props) {
  // 一覧で選ばれている観光地の id（何も選んでいなければ null）
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // 「行ったことある」にしている観光地の id（最初はサーバーから受け取った一覧）
  const [visitedIds, setVisitedIds] = useState<string[]>(visitedSpotIds);

  // 「行ったことある」を保存できなかったときのお知らせ（なければ ""）
  const [visitedError, setVisitedError] = useState("");

  // 「行ったことある」ボタンが押されたとき
  async function handleToggleVisited(spotId: string) {
    const wasVisited = visitedIds.includes(spotId);
    const previousIds = visitedIds;

    // 先に画面を変えておく（保存を待たずにすぐ反応するように）
    if (wasVisited) {
      setVisitedIds(visitedIds.filter((id) => id !== spotId));
    } else {
      setVisitedIds([...visitedIds, spotId]);
    }
    setVisitedError("");

    // サーバーに保存する。失敗したら画面を元に戻す
    try {
      await setVisited(spotId, !wasVisited);
    } catch (error) {
      console.error(error);
      setVisitedIds(previousIds);
      setVisitedError("保存できませんでした。ログインし直してから、もう一度試してください。");
    }
  }

  const results = diagnosis.results;
  const best = results[0]; // 1位
  const bestSpot = best.spot;

  // 文章から読み取った好み（読み取れていなければ空の配列）
  let textWeightLabels: string[] = [];
  if (diagnosis.textWeights !== null) {
    textWeightLabels = describeTextWeights(diagnosis.textWeights);
  }

  return (
    <main className="flex-1 bg-slate-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* 履歴から開いたとき：いつの提案か と、そのときの回答 */}
        {savedInfo !== undefined && (
          <div className="mb-4 rounded-2xl bg-white px-6 py-4 text-sm text-slate-600 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <span className="font-bold text-slate-900">{savedInfo.savedAtLabel}</span> の提案
              </p>
              <Link href="/history" className="font-bold text-emerald-700 underline">
                提案の履歴へ戻る
              </Link>
            </div>

            {/* <details> は、クリックすると中身が開く部品。最初は閉じている */}
            <details className="mt-2">
              <summary className="cursor-pointer text-slate-700">このときの回答を見る</summary>
              <ul className="mt-2 space-y-1">
                {savedInfo.answerLines.map((line) => (
                  <li key={line.question}>
                    {line.question} → <span className="font-bold text-slate-800">{line.answer}</span>
                    {line.note !== "" && <span className="text-slate-500">（補足: {line.note}）</span>}
                  </li>
                ))}
                {savedInfo.detailText !== "" && (
                  <li>
                    最後の自由入力 → <span className="font-bold text-slate-800">{savedInfo.detailText}</span>
                  </li>
                )}
              </ul>
            </details>
          </div>
        )}

        {/* 1位の発表 */}
        <section className="rounded-3xl bg-white p-8 shadow-sm">
          <p className="text-sm font-bold tracking-widest text-emerald-700">RESULT</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            あなたにおすすめの旅行先は「{bestSpot.name}」！
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {bestSpot.area}（{bestSpot.regionLabel}エリア）・{bestSpot.genreLabel}・費用{" "}
            {getBudgetLabel(bestSpot.budget)}
          </p>

          {/* AI が書いたおすすめの理由 */}
          {best.reason !== "" && (
            <p className="mt-4 rounded-2xl bg-emerald-50 p-4 leading-7 text-emerald-900">{best.reason}</p>
          )}

          {/* 1位で見つかったハッシュタグ */}
          <HashtagMatchList matches={best.hashtagMatches} />

          {/* 説明文と豆知識 */}
          <p className="mt-4 leading-7 text-slate-600">{bestSpot.description}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
            {bestSpot.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>

          {/* どうやって選んだか */}
          {diagnosis.isAIRecommendation && (
            <p className="mt-4 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              AI があなたの回答と文章を読んで順番を決めました
            </p>
          )}
          {!diagnosis.isAIRecommendation && (
            <p className="mt-4 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
              AI が使えなかったため、ルールに従って計算しました
            </p>
          )}

          {/* 文章から読み取った好み */}
          {textWeightLabels.length > 0 && (
            <div className="mt-4 rounded-2xl bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-800">AI が文章から読み取ったあなたの好み</p>
              <p className="mt-2 text-sm text-amber-900">{textWeightLabels.join("　")}</p>
            </div>
          )}

          {/* ハッシュタグ検索の結果（ハッシュタグが書かれていたときだけ） */}
          {diagnosis.hashtagSummaries.length > 0 && (
            <div className="mt-4 rounded-2xl bg-sky-50 p-4">
              <p className="text-sm font-bold text-sky-800">ハッシュタグ検索の結果</p>
              <ul className="mt-2 space-y-1 text-sm text-sky-900">
                {diagnosis.hashtagSummaries.map((summary) => (
                  <li key={summary.hashtag}>
                    <span className="font-bold">#{summary.hashtag}</span>　{describeHashtagSummary(summary)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 地図（左）とランキング（右） */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="h-[420px] overflow-hidden rounded-3xl bg-white shadow-sm lg:h-[600px]">
            <SpotMap results={results} selectedId={selectedId} onSelect={setSelectedId} />
          </div>

          <ol className="grid gap-3">
            {visitedError !== "" && (
              <li role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {visitedError}
              </li>
            )}
            {results.map((result, index) => (
              <li key={result.spot.id}>
                <RankingCard
                  result={result}
                  rank={index + 1}
                  isSelected={selectedId === result.spot.id}
                  isVisited={visitedIds.includes(result.spot.id)}
                  onClick={() => setSelectedId(result.spot.id)}
                  onToggleVisited={() => handleToggleVisited(result.spot.id)}
                />
              </li>
            ))}
          </ol>
        </div>

        {/* 下のボタン */}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/diagnosis" className={primaryButton}>
            もう一度診断する
          </Link>
          <Link href="/history" className={secondaryButton}>
            提案の履歴
          </Link>
          <Link href="/" className={secondaryButton}>
            ホームへ
          </Link>
        </div>
      </div>
    </main>
  );
}
