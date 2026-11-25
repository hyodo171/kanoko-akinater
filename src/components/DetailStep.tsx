// =============================================
// 最後の自由入力の画面
// 状態（state）は持たず、親（診断ページ）から渡された値を表示するだけ。
// =============================================

import { MAX_DETAIL_LENGTH } from "@/lib/questions";
import { primaryButton, secondaryButton } from "./buttonStyles";

type Props = {
  detailText: string; // 入力されている文字
  onChange: (text: string) => void; // 文字が入力されたときに呼ぶ関数
  onBack: () => void; // 「戻る」を押したときに呼ぶ関数
  onSubmit: () => void; // 「診断結果を見る」を押したときに呼ぶ関数
};

export default function DetailStep({ detailText, onChange, onBack, onSubmit }: Props) {
  return (
    <>
      <p className="text-sm font-bold text-emerald-700">最後に</p>

      <label htmlFor="detail-text" className="mt-3 block text-2xl font-bold text-slate-900">
        より詳しい希望があれば入力してください
      </label>
      <p className="mt-2 text-sm text-slate-600">
        「海鮮」「世界遺産」「温泉」などのキーワードが診断に反映されます（任意）。
      </p>

      <textarea
        id="detail-text"
        value={detailText}
        onChange={(event) => onChange(event.target.value)}
        placeholder="例：歴史的な町並みを、あまり歩かずに楽しみたい"
        rows={5}
        maxLength={MAX_DETAIL_LENGTH}
        className="mt-4 w-full resize-y rounded-xl border border-slate-300 p-4 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
      />
      <p className="mt-2 text-right text-sm text-slate-500">
        {detailText.length} / {MAX_DETAIL_LENGTH}文字
      </p>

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
