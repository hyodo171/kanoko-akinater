// =============================================
// 投稿フォームの「場所」の入力欄
//
// 場所の名前を打つと、アプリにある近い観光地を、すぐ下に候補として出す。
//   - 候補を押した → その観光地の口コミとして投稿する
//   - 押さなかった → アプリにない新しい場所として投稿する
//     （ただし、名前がアプリの観光地とそのまま同じなら、サーバーがその観光地の口コミにする）
//
// 候補を探すのはブラウザの中だけで、1文字打つたびにすぐ変わる（サーバーや AI は使わない）。
// =============================================

"use client";

import { useState } from "react";
import { findExactPlace, findPlaceCandidates } from "@/lib/placeMatch";
import type { SpotChoice } from "@/lib/placeMatch";
import { MAX_PLACE_AREA_LENGTH, MAX_PLACE_NAME_LENGTH } from "@/lib/postLimits";
import { fieldLabel, textInput } from "./formStyles";

type Props = {
  spots: SpotChoice[]; // アプリの観光地の一覧（id・名前・市区町村だけ）
};

export default function PlaceField({ spots }: Props) {
  // 場所の名前と市区町村（入力欄の中身）
  const [placeName, setPlaceName] = useState("");
  const [placeArea, setPlaceArea] = useState("");
  // 候補から選んだ観光地（選んでいなければ null = 新しい場所）
  const [selectedSpot, setSelectedSpot] = useState<SpotChoice | null>(null);

  // 近い観光地の候補（観光地を選んだあとは出さない）
  let candidates: SpotChoice[] = [];
  if (selectedSpot === null) {
    candidates = findPlaceCandidates(placeName, spots);
  }

  function handleNameChange(value: string) {
    setPlaceName(value);
    // 選んだ観光地の名前から書き換えたら、選んだのを取り消す
    if (selectedSpot !== null && value !== selectedSpot.name) {
      setSelectedSpot(null);
    }
  }

  function handleSelect(spot: SpotChoice) {
    setSelectedSpot(spot);
    setPlaceName(spot.name);
  }

  const trimmedName = placeName.trim();

  // 名前がアプリの観光地とそのまま同じか（同じなら、候補を押さずに投稿しても、その観光地の口コミになる）
  const exactSpot = findExactPlace(placeName, spots);
  let notSelectedText = `当てはまらなければ、このまま新しい場所「${trimmedName}」として投稿されます。`;
  if (exactSpot !== undefined) {
    notSelectedText = `押さずに投稿しても、名前が同じ「${exactSpot.name}」の口コミになります。`;
  }

  return (
    <div className="grid gap-3">
      {/* サーバーに「どの場所として投稿するか」を伝えるための、画面に見えない値 */}
      <input type="hidden" name="placeType" value={selectedSpot === null ? "new" : "spot"} />
      <input type="hidden" name="spotId" value={selectedSpot?.id ?? ""} />

      <label className={fieldLabel}>
        どこについての投稿ですか？（場所の名前）
        <input
          name="placeName"
          required
          maxLength={MAX_PLACE_NAME_LENGTH}
          value={placeName}
          onChange={(event) => handleNameChange(event.target.value)}
          autoComplete="off" // ブラウザの入力の履歴が、候補の上に重ならないようにする
          placeholder="例: 長谷寺、江ノ島、近所の〇〇カフェ"
          className={textInput}
        />
      </label>

      {/* ---------- 観光地を選んだとき ---------- */}
      {selectedSpot !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-50 p-4 text-sm">
          <p className="font-bold text-emerald-900">
            ✓ アプリの観光地「{selectedSpot.name}」（{selectedSpot.area}）の口コミとして投稿します
          </p>
          <button
            type="button"
            onClick={() => setSelectedSpot(null)}
            className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-emerald-800 hover:bg-emerald-100"
          >
            選び直す
          </button>
        </div>
      )}

      {/* ---------- 選んでいないとき：近い観光地の候補 ---------- */}
      {selectedSpot === null && candidates.length > 0 && (
        <div className="grid gap-2 rounded-2xl bg-slate-50 p-4 text-sm">
          <p className="font-bold text-slate-700">アプリにある観光地ですか？ 当てはまるものを押してください</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {candidates.map((spot) => (
              <li key={spot.id}>
                {/* type="button" にしないと、押したときにフォームが送られてしまう */}
                <button
                  type="button"
                  onClick={() => handleSelect(spot)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-left hover:border-emerald-600 hover:bg-emerald-50"
                >
                  <span className="font-bold text-slate-900">{spot.name}</span>
                  <span className="ml-1 text-xs text-slate-500">{spot.area}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">{notSelectedText}</p>
        </div>
      )}

      {/* ---------- 選んでいないとき：候補がない ---------- */}
      {selectedSpot === null && candidates.length === 0 && trimmedName !== "" && (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-900">
          アプリにない新しい場所「{trimmedName}」として投稿します
        </p>
      )}

      {/* 市区町村は、新しい場所のときだけ書いてもらう（観光地なら、アプリが知っている） */}
      {selectedSpot === null && (
        <label className={fieldLabel}>
          市区町村（分かれば）
          <input
            name="placeArea"
            maxLength={MAX_PLACE_AREA_LENGTH}
            value={placeArea}
            onChange={(event) => setPlaceArea(event.target.value)}
            placeholder="例: 鎌倉市"
            className={textInput}
          />
        </label>
      )}
    </div>
  );
}
