// =============================================
// 投稿のフォーム
//
// ログインのフォームと違い、useActionState ではなく onSubmit で送っている。
// React の <form action> は、送ったあとに入力欄を空に戻すので、
// エラーのとき、書いた本文や選んだタグが消えてしまうため。
// =============================================

"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { submitPost } from "@/app/posts/actions";
import {
  MAX_IMAGE_MEGABYTES,
  MAX_PLACE_AREA_LENGTH,
  MAX_PLACE_NAME_LENGTH,
  MAX_POST_BODY_LENGTH,
} from "@/lib/postLimits";
import { tagList } from "@/lib/tags";
import { primaryButton } from "./buttonStyles";
import { errorMessage, fieldLabel, textInput } from "./formStyles";

// 観光地の選択肢（地域ごとのまとまり）
export type SpotOptionGroup = {
  regionLabel: string; // 地域の名前（例: "鎌倉"）
  spots: { id: string; name: string; area: string }[];
};

type Props = {
  spotGroups: SpotOptionGroup[];
};

export default function PostForm({ spotGroups }: Props) {
  // 「既存の観光地への口コミ」か「新しい場所の紹介」か
  const [placeType, setPlaceType] = useState<"spot" | "new">("spot");
  // エラーの文（なければ ""）
  const [error, setError] = useState("");
  // useTransition は「送信中かどうか」を教えてくれる道具。startTransition の中で送る
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // ブラウザが普通にフォームを送ってページを移動するのを止める
    event.preventDefault();

    // フォームに入っている値を、まとめて FormData にする（画像のファイルも入る）
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      // 成功したときは、サーバー側でページが移動する（ここには戻ってこない）
      const result = await submitPost(formData);
      setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-6">
      {/* ---------- 何について投稿するか ---------- */}
      <fieldset className="grid gap-2">
        <legend className="text-sm font-bold text-slate-700">何について投稿しますか？</legend>
        <label className="flex items-center gap-2 text-slate-700">
          <input
            type="radio"
            name="placeType"
            value="spot"
            checked={placeType === "spot"}
            onChange={() => setPlaceType("spot")}
          />
          アプリにある観光地の口コミ
        </label>
        <label className="flex items-center gap-2 text-slate-700">
          <input
            type="radio"
            name="placeType"
            value="new"
            checked={placeType === "new"}
            onChange={() => setPlaceType("new")}
          />
          アプリにない新しい場所の紹介
        </label>
      </fieldset>

      {/* 既存の観光地を選ぶ */}
      {placeType === "spot" && (
        <label className={fieldLabel}>
          観光地
          <select name="spotId" required defaultValue="" className={textInput}>
            <option value="" disabled>
              選んでください
            </option>
            {/* optgroup は、選択肢を見出しごとにまとめるタグ */}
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
        </label>
      )}

      {/* 新しい場所を書く */}
      {placeType === "new" && (
        <div className="grid gap-4">
          <label className={fieldLabel}>
            場所の名前
            <input name="placeName" required maxLength={MAX_PLACE_NAME_LENGTH} className={textInput} />
          </label>
          <label className={fieldLabel}>
            市区町村（分かれば）
            <input
              name="placeArea"
              maxLength={MAX_PLACE_AREA_LENGTH}
              placeholder="例: 鎌倉市"
              className={textInput}
            />
          </label>
        </div>
      )}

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

      <button type="submit" disabled={isPending} className={primaryButton}>
        {isPending ? "投稿中…" : "投稿する"}
      </button>
    </form>
  );
}
