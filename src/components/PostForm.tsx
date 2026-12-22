// =============================================
// 投稿のフォーム
//
// ログインのフォームと違い、useActionState ではなく onSubmit で送っている。
// React の <form action> は、送ったあとに入力欄を空に戻すので、
// エラーのとき、書いた本文や選んだタグが消えてしまうため。
//
// 場所は、名前を打つと近い観光地が候補に出る（PlaceField）。
// 候補を押せばその観光地の口コミ、押さなければ新しい場所として投稿する。
// =============================================

"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { submitPost } from "@/app/posts/actions";
import type { SpotChoice } from "@/lib/placeMatch";
import { MAX_IMAGE_BYTES, MAX_IMAGE_MEGABYTES, MAX_POST_BODY_LENGTH } from "@/lib/postLimits";
import { tagList } from "@/lib/tags";
import { primaryButton } from "./buttonStyles";
import { errorMessage, fieldLabel, textInput } from "./formStyles";
import PlaceField from "./PlaceField";

type Props = {
  spots: SpotChoice[]; // アプリの観光地の一覧（場所の候補を出すのに使う）
};

export default function PostForm({ spots }: Props) {
  // エラーの文（なければ ""）
  const [error, setError] = useState("");
  // useTransition は「送信中かどうか」を教えてくれる道具。startTransition の中で送る
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // ブラウザが普通にフォームを送ってページを移動するのを止める
    event.preventDefault();

    // フォームに入っている値を、まとめて FormData にする（画像のファイルも入る）
    const formData = new FormData(event.currentTarget);

    // 画像が大きすぎないかを、送る前にブラウザで確かめる。
    // 大きすぎるデータは、サーバーの入口（Next.js）で受け取りを断られてしまい、
    // サーバーの「5MBまで」というチェックまで届かずに、ページがエラーになってしまうため。
    const image = formData.get("image");
    if (image instanceof File && image.size > MAX_IMAGE_BYTES) {
      setError(`画像は${MAX_IMAGE_MEGABYTES}MBまでにしてください。`);
      return;
    }

    startTransition(async () => {
      try {
        // 成功したときは、サーバー側でページが移動する（ここには戻ってこない）
        const result = await submitPost(formData);
        setError(result.error);
      } catch (submitError) {
        // Next.js は、ページの移動（redirect）を「特別なエラー」を投げて伝える。
        // それは失敗ではないので、ここで受け止めずに Next.js へ返す
        // （返さないと、投稿できたのに一瞬「送れませんでした」と出てしまう）
        unstable_rethrow(submitError);

        // 通信が切れた・サーバーが止まっている など。ページを壊さずに、エラーの文を出す
        console.error(submitError);
        setError("送れませんでした。通信の状態を確かめて、もう一度試してください。");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-6">
      {/* ---------- 場所 ---------- */}
      <PlaceField spots={spots} />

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
