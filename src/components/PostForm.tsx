// =============================================
// 投稿のフォーム
//
// ログインのフォームと違い、useActionState ではなく onSubmit で送っている。
// React の <form action> は、送ったあとに入力欄を空に戻すので、
// エラーのとき、書いた本文や選んだタグが消えてしまうため。
//
// 場所は、名前を書くだけでよい。書き終えたら（入力欄から離れたら）サーバーで確かめて、
// アプリの観光地なら「その観光地の口コミ」、なければ「新しい場所」として投稿する。
// 名前で決まらないときは、サーバーが AI に聞く。
// =============================================

"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { checkPlace, submitPost } from "@/app/posts/actions";
import type { PlaceCheck } from "@/lib/placeMatch";
import {
  MAX_IMAGE_MEGABYTES,
  MAX_PLACE_AREA_LENGTH,
  MAX_PLACE_NAME_LENGTH,
  MAX_POST_BODY_LENGTH,
} from "@/lib/postLimits";
import { tagList } from "@/lib/tags";
import { primaryButton } from "./buttonStyles";
import { errorMessage, fieldLabel, textInput } from "./formStyles";
import PlaceCheckPanel, { NEW_PLACE } from "./PlaceCheckPanel";

// 観光地の選択肢（地域ごとのまとまり）
export type SpotOptionGroup = {
  regionLabel: string; // 地域の名前（例: "鎌倉"）
  spots: { id: string; name: string; area: string }[];
};

type Props = {
  spotGroups: SpotOptionGroup[];
};

// 確かめた結果と、それがどの入力に対する結果か
type CheckedPlace = {
  key: string; // 確かめたときの「名前＋市区町村」
  check: PlaceCheck;
};

// 名前と市区町村から、確かめ直しが必要かを見分けるための文字を作る
function makePlaceKey(placeName: string, placeArea: string): string {
  return `${placeName.trim()}\n${placeArea.trim()}`;
}

// 投稿する前に、利用者に結果を見て確かめてもらう必要があるか
// （AI の判断はまちがうことがあり、候補がいくつかのときは選んでもらう必要がある）
function needsConfirmation(check: PlaceCheck): boolean {
  if (check.kind === "choices") {
    return true;
  }
  return check.kind === "spot" && check.reason === "ai";
}

// 確かめた結果から、最初に選んでおくもの（観光地の id か NEW_PLACE。候補がいくつかなら "" = まだ）
function getDefaultSelection(check: PlaceCheck): string {
  if (check.kind === "spot") {
    return check.spot.id;
  }
  if (check.kind === "new") {
    return NEW_PLACE;
  }
  return "";
}

export default function PostForm({ spotGroups }: Props) {
  // 場所の名前と市区町村（入力欄の中身）
  const [placeName, setPlaceName] = useState("");
  const [placeArea, setPlaceArea] = useState("");
  // 場所を確かめた結果（まだなら null）
  const [checked, setChecked] = useState<CheckedPlace | null>(null);
  // どの場所として投稿するか（観光地の id か NEW_PLACE。まだなら ""）
  const [selection, setSelection] = useState("");
  // 場所を確かめている途中か
  const [isChecking, setIsChecking] = useState(false);
  // エラーの文（なければ ""）
  const [error, setError] = useState("");
  // useTransition は「送信中かどうか」を教えてくれる道具。startTransition の中で送る
  const [isPending, startTransition] = useTransition();

  const currentKey = makePlaceKey(placeName, placeArea);
  // 確かめた結果が、いまの入力に対するものか（名前を書き換えたら、確かめ直す）
  const isCheckFresh = checked !== null && checked.key === currentKey;

  // サーバーで場所を確かめる。確かめた結果を返す。失敗したら null
  async function runCheck(): Promise<PlaceCheck | null> {
    if (placeName.trim() === "") {
      return null;
    }
    setIsChecking(true);
    const result = await checkPlace(placeName, placeArea);
    setIsChecking(false);

    if (result.kind === "error") {
      setError(result.error);
      return null;
    }
    setChecked({ key: currentKey, check: result });
    setSelection(getDefaultSelection(result));
    setError("");
    return result;
  }

  // 名前や市区町村の入力欄から離れたときに、まだ確かめていなければ確かめる
  function handlePlaceBlur() {
    if (!isCheckFresh && !isChecking) {
      void runCheck(); // void は「終わるのを待たない」という印
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // ブラウザが普通にフォームを送ってページを移動するのを止める
    event.preventDefault();

    // フォームに入っている値を、まとめて FormData にする（画像のファイルも入る）
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      // まだ場所を確かめていなければ、ここで確かめる
      let finalSelection = selection;
      if (!isCheckFresh) {
        const check = await runCheck();
        if (check === null) {
          return;
        }
        // AI の判断や、候補がいくつかあるときは、結果を見てもらってから投稿する
        if (needsConfirmation(check)) {
          setError("場所を確かめました。上の内容でよければ、もう一度「投稿する」を押してください。");
          return;
        }
        finalSelection = getDefaultSelection(check);
      }
      if (finalSelection === "") {
        setError("どの場所の投稿かを選んでから、もう一度「投稿する」を押してください。");
        return;
      }

      // どの場所として投稿するかを、フォームの値に足す
      if (finalSelection === NEW_PLACE) {
        formData.set("placeType", "new");
      } else {
        formData.set("placeType", "spot");
        formData.set("spotId", finalSelection);
      }

      // 成功したときは、サーバー側でページが移動する（ここには戻ってこない）
      const result = await submitPost(formData);
      setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-6">
      {/* ---------- 場所 ---------- */}
      <div className="grid gap-4">
        <label className={fieldLabel}>
          どこについての投稿ですか？（場所の名前）
          <input
            name="placeName"
            required
            maxLength={MAX_PLACE_NAME_LENGTH}
            value={placeName}
            onChange={(event) => setPlaceName(event.target.value)}
            onBlur={handlePlaceBlur}
            placeholder="例: 長谷寺、江ノ島、近所の〇〇カフェ"
            className={textInput}
          />
        </label>
        <label className={fieldLabel}>
          市区町村（分かれば）
          <input
            name="placeArea"
            maxLength={MAX_PLACE_AREA_LENGTH}
            value={placeArea}
            onChange={(event) => setPlaceArea(event.target.value)}
            onBlur={handlePlaceBlur}
            placeholder="例: 鎌倉市"
            className={textInput}
          />
        </label>
        <p className="text-xs text-slate-500">
          アプリにある観光地なら、その観光地の口コミになります。ない場所なら、新しい場所として紹介されます。
        </p>

        {isChecking && (
          <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">場所を確かめています…</p>
        )}
        {!isChecking && isCheckFresh && (
          <PlaceCheckPanel
            check={checked.check}
            placeName={placeName.trim()}
            selection={selection}
            onSelect={setSelection}
            spotGroups={spotGroups}
          />
        )}
      </div>

      {/* ---------- 本文 ---------- */}
      <label className={fieldLabel}>
        本文（{MAX_POST_BODY_LENGTH}文字まで）
        <textarea
          name="body"
          required
          rows={6}
          maxLength={MAX_POST_BODY_LENGTH}
          placeholder="おすすめの過ごし方や、行ってみた感想を書いてください"
          className={`resize-y ${textInput}`}
        />
      </label>

      {/* ---------- タグ ---------- */}
      <fieldset className="grid gap-2">
        <legend className="text-sm font-bold text-slate-700">タグ（1つ以上。タグで投稿を探せるようになります）</legend>
        <div className="flex flex-wrap gap-2">
          {tagList.map((tag) => (
            <label
              key={tag.key}
              className="flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1 text-sm text-slate-700 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50 has-[:checked]:text-emerald-800"
            >
              <input type="checkbox" name="tags" value={tag.key} className="accent-emerald-700" />
              {tag.label}
            </label>
          ))}
        </div>
      </fieldset>

      {/* ---------- 画像 ---------- */}
      <label className={fieldLabel}>
        写真（なくてもよい。JPEG・PNG・WebP、{MAX_IMAGE_MEGABYTES}MBまで）
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="text-sm font-normal text-slate-700"
        />
      </label>

      {error !== "" && (
        <p role="alert" className={errorMessage}>
          {error}
        </p>
      )}

      <button type="submit" disabled={isPending || isChecking} className={primaryButton}>
        {isPending ? "投稿中…" : "投稿する"}
      </button>
    </form>
  );
}
