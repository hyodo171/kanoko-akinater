// =============================================
// 最後の自由入力の画面
// 状態（state）は持たず、親（診断ページ）から渡された値を表示するだけ。
// =============================================

import { MAX_HASHTAGS } from "@/lib/hashtags";
import { MAX_DETAIL_LENGTH } from "@/lib/questions";
import { primaryButton, secondaryButton } from "./buttonStyles";

type Props = {
  detailText: string; // 入力されている文字
  onChange: (text: string) => void; // 文字が入力されたときに呼ぶ関数
  excludeVisited: boolean; // 「行ったことある場所を外す」にチェックが入っているか
  onExcludeVisitedChange: (checked: boolean) => void; // チェックが変わったときに呼ぶ関数
  onBack: () => void; // 「戻る」を押したときに呼ぶ関数
  onSubmit: () => void; // 「診断結果を見る」を押したときに呼ぶ関数
};

export default function DetailStep({
  detailText,
  onChange,
  excludeVisited,
  onExcludeVisitedChange,
  onBack,
  onSubmit,
}: Props) {
  return (
    <>
      <p className="text-sm font-bold text-emerald-700">最後に</p>

      <label htmlFor="detail-text" className="mt-3 block text-2xl font-bold text-slate-900">
        より詳しい希望があれば入力してください
      </label>
      <p className="mt-2 text-sm text-slate-600">
        「海鮮」「世界遺産」「温泉」などのキーワードが診断に反映されます（任意）。
      </p>

      {/* ハッシュタグ検索の使い方 */}
      <div className="mt-4 rounded-xl bg-sky-50 p-4 text-sm leading-6 text-sky-900">
        <p className="font-bold">ハッシュタグ検索が使えます</p>
        <p className="mt-1">
          単語の前に「#」を付けると（例：<span className="font-bold">#アジサイ #大仏</span>
          ）、観光地の説明や豆知識、みんなの投稿からその単語を探して、見つかった場所を優先します。
        </p>
        <p className="mt-1 text-sky-800">
          ・単語と単語の間は空白で区切ってください　・全角の「＃」でも使えます　・{MAX_HASHTAGS}個まで
        </p>
      </div>

      <textarea
        id="detail-text"
        value={detailText}
        onChange={(event) => onChange(event.target.value)}
        placeholder="例：歴史的な町並みを、あまり歩かずに楽しみたい #アジサイ"
        rows={5}
        maxLength={MAX_DETAIL_LENGTH}
        className="mt-4 w-full resize-y rounded-xl border border-slate-300 p-4 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
      />
      <p className="mt-2 text-right text-sm text-slate-500">
        {detailText.length} / {MAX_DETAIL_LENGTH}文字
      </p>

      {/* 提案の条件 */}
      <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 text-slate-900 hover:bg-slate-50">
        <input
          type="checkbox"
          checked={excludeVisited}
          onChange={(event) => onExcludeVisitedChange(event.target.checked)}
          className="h-5 w-5 accent-emerald-700"
        />
        <span>
          「行ったことある」にした場所は外して提案する
          <span className="block text-xs text-slate-500">まだ行ったことのない場所に出会いやすくなります</span>
        </span>
      </label>
      <p className="mt-2 text-sm text-slate-500">※ 今の月に見ごろの場所は、少し優先して提案します。</p>

      <div className="mt-8 flex gap-3">
        <button type="button" onClick={onBack} className={secondaryButton}>
          戻る
        </button>
        <button type="button" onClick={onSubmit} className={`flex-1 ${primaryButton}`}>
          診断結果を見る
        </button>
      </div>
    </>
  );
}
