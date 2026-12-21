// =============================================
// 投稿フォームの「どの場所として投稿するか」の表示
//
// 書かれた場所の名前を確かめた結果（名前が一致・AI が判断・候補がいくつか・見つからない）を見せて、
// 「この観光地の口コミ」か「新しい場所」かを、利用者が最後に選び直せるようにする。
// =============================================

"use client";

import type { PlaceCheck, SpotChoice } from "@/lib/placeMatch";
import { textInput } from "./formStyles";
import type { SpotOptionGroup } from "./PostForm";

// 新しい場所として投稿するときの選択の値（観光地の id と重ならない文字）
export const NEW_PLACE = "new";

type Props = {
  check: PlaceCheck; // 場所を確かめた結果
  placeName: string; // 書かれた場所の名前
  selection: string; // いま選ばれているもの（観光地の id か NEW_PLACE。まだなら ""）
  onSelect: (selection: string) => void; // 選び直したときに呼ぶ
  spotGroups: SpotOptionGroup[]; // 一覧から選び直すときの、全部の観光地
};

// 確かめた結果の説明の文
function describeCheck(check: PlaceCheck): string {
  if (check.kind === "spot") {
    if (check.reason === "name") {
      return `アプリの観光地「${check.spot.name}」と名前が一致しました。`;
    }
    if (check.reason === "partial") {
      return `アプリの観光地「${check.spot.name}」のことだと思います。`;
    }
    return `AI が、アプリの観光地「${check.spot.name}」のことだと判断しました。違っていたら選び直してください。`;
  }
  if (check.kind === "choices") {
    return "アプリの観光地に、似た名前がいくつかあります。どれのことですか？";
  }
  return "アプリの観光地には見つかりませんでした。新しい場所として投稿します。あるはずなら、一覧から選び直してください。";
}

// 候補として並べる観光地
function getCandidates(check: PlaceCheck): SpotChoice[] {
  if (check.kind === "spot") {
    return [check.spot];
  }
  if (check.kind === "choices") {
    return check.spots;
  }
  return [];
}

// 全部の観光地の中から、id で名前を探す（一覧から選び直したとき用）
function findSpotName(spotGroups: SpotOptionGroup[], spotId: string): string {
  for (const group of spotGroups) {
    for (const spot of group.spots) {
      if (spot.id === spotId) {
        return spot.name;
      }
    }
  }
  return "";
}

export default function PlaceCheckPanel({ check, placeName, selection, onSelect, spotGroups }: Props) {
  const candidates = getCandidates(check);

  // 最後にどう投稿されるかの文
  let resultText = "上から選んでください";
  if (selection === NEW_PLACE) {
    resultText = `アプリにない新しい場所「${placeName}」として投稿します`;
  } else if (selection !== "") {
    resultText = `「${findSpotName(spotGroups, selection)}」の口コミとして投稿します`;
  }

  // 一覧の選択肢は、観光地を選んでいるときだけその観光地を表示する
  let listValue = "";
  if (selection !== NEW_PLACE) {
    listValue = selection;
  }

  return (
    <div className="grid gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-slate-700">
      <p className="font-bold text-emerald-900">{describeCheck(check)}</p>

      {/* 候補と「新しい場所」から選ぶ */}
      <fieldset className="grid gap-2">
        <legend className="sr-only">どの場所として投稿するか</legend>
        {candidates.map((spot) => (
          <label key={spot.id} className="flex items-center gap-2">
            <input
              type="radio"
              name="placeSelection"
              checked={selection === spot.id}
              onChange={() => onSelect(spot.id)}
              className="accent-emerald-700"
            />
            {spot.name}（{spot.area}）の口コミ
          </label>
        ))}
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="placeSelection"
            checked={selection === NEW_PLACE}
            onChange={() => onSelect(NEW_PLACE)}
            className="accent-emerald-700"
          />
          アプリにない新しい場所として投稿する
        </label>
      </fieldset>

      {/* 候補に正しいものがないときのために、全部の観光地から選び直せるようにしておく */}
      {/* details は、クリックすると中身が開くタグ */}
      <details>
        <summary className="cursor-pointer text-emerald-800 underline">一覧から選び直す</summary>
        <select
          value={listValue}
          onChange={(event) => onSelect(event.target.value)}
          className={`mt-2 w-full ${textInput}`}
        >
          <option value="" disabled>
            観光地を選んでください
          </option>
          {spotGroups.map((group) => (
            <optgroup key={group.regionLabel} label={group.regionLabel}>
              {group.spots.map((spot) => (
                <option key={spot.id} value={spot.id}>
                  {spot.name}（{spot.area}）
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </details>

      <p className="font-bold text-slate-900">→ {resultText}</p>
    </div>
  );
}
