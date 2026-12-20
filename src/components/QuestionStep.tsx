// =============================================
// 質問1問分の画面
// 状態（state）は持たず、親（診断ページ）から渡された値を表示するだけ。
// =============================================

import Link from "next/link";
import { MAX_NOTE_LENGTH, NOTE_PLACEHOLDER } from "@/lib/questions";
import type { Question } from "@/lib/questions";
import { primaryButton, secondaryButton } from "./buttonStyles";
import Character from "./Character";

type Props = {
  question: Question; // 表示する質問
  questionNumber: number; // 何問目か（1から数える）
  totalCount: number; // 質問の総数
  selectedAnswer: string | undefined; // 選ばれている選択肢の value（未選択なら undefined）
  note: string; // 補足欄に入力されている文字
  isLoading: boolean; // AI が次の質問を選んでいる途中かどうか
  onSelect: (value: string) => void; // 選択肢を選んだときに呼ぶ関数
  onNoteChange: (text: string) => void; // 補足欄に入力したときに呼ぶ関数
  onNext: () => void; // 「次へ」を押したときに呼ぶ関数
  onBack: () => void; // 「戻る」を押したときに呼ぶ関数
};

// 選択肢の枠の見た目。選ばれているかどうかで色を変える
function getOptionClassName(isSelected: boolean): string {
  const base = "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3";

  if (isSelected) {
    return `${base} border-emerald-600 bg-emerald-50`;
  }
  return `${base} border-slate-300 bg-white hover:bg-slate-50`;
}

export default function QuestionStep({
  question,
  questionNumber,
  totalCount,
  selectedAnswer,
  note,
  isLoading,
  onSelect,
  onNoteChange,
  onNext,
  onBack,
}: Props) {
  const isFirstQuestion = questionNumber === 1;
  const isAnswered = selectedAnswer !== undefined;
  const progressPercent = (questionNumber / totalCount) * 100;

  // 補足欄の id。<label> と <textarea> を結びつけるのに使う（例: "note-q_sea"）
  const noteId = `note-${question.id}`;

  // 質問の種類の表示
  let tierLabel = "あなたに合わせた質問";
  if (question.tier === "required") {
    tierLabel = "まずは基本の質問";
  }

  // 「次へ」ボタンの文字。AI が考えている間は表示を変える
  let nextButtonLabel = "次へ";
  if (isLoading) {
    nextButtonLabel = "AI が次の質問を選んでいます…";
  }

  return (
    <>
      {/* 何問目か と 進捗バー */}
      <p className="text-sm font-bold text-emerald-700">
        質問 {questionNumber} / {totalCount}
        <span className="ml-2 font-normal text-slate-500">{tierLabel}</span>
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full bg-emerald-600" style={{ width: `${progressPercent}%` }} />
      </div>

      {/* 質問文 と 選択肢（AI が考えている間は操作できないようにする） */}
      <fieldset className="mt-6" disabled={isLoading}>
        {/* 質問文は上の真ん中に置く（w-full で横幅いっぱいにしてから、text-center で中央に寄せる） */}
        <legend className="w-full text-center text-2xl font-bold text-slate-900">{question.text}</legend>

        {/*
          左にキャラクター、右に選択肢を横に並べる。
          grid-cols-[7rem_1fr] は「1列目は 7rem の幅、2列目は残り全部」という指定。
          スマホでは 7rem（約110px）、md（画面の幅が768px以上）では 14rem（約220px）にする。
        */}
        <div className="mt-8 grid grid-cols-[7rem_1fr] items-center gap-4 md:grid-cols-[14rem_1fr] md:gap-8">
          <Character className="h-auto w-full" />

          <div className="grid gap-3">
            {/* 選択肢は質問ごとに違う（「はい〜いいえ」や「ひとり / 友達 / ...」など） */}
            {question.choices.map((choice) => (
              <label key={choice.value} className={getOptionClassName(selectedAnswer === choice.value)}>
                <input
                  type="radio"
                  name={question.id}
                  value={choice.value}
                  checked={selectedAnswer === choice.value}
                  onChange={() => onSelect(choice.value)}
                  className="h-5 w-5 accent-emerald-700"
                />
                <span className="text-slate-900">{choice.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 補足欄（入力は任意） */}
        <div className="mt-6">
          <label htmlFor={noteId} className="block text-sm font-bold text-slate-700">
            補足があれば書いてください（任意）
          </label>
          <textarea
            id={noteId}
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder={NOTE_PLACEHOLDER}
            rows={3}
            maxLength={MAX_NOTE_LENGTH}
            className="mt-2 w-full resize-y rounded-xl border border-slate-300 p-3 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
          <p className="mt-1 text-right text-sm text-slate-500">
            {note.length} / {MAX_NOTE_LENGTH}文字
          </p>
        </div>
      </fieldset>

      {/* 戻る・次へ ボタン */}
      <div className="mt-8 flex gap-3">
        {isFirstQuestion && (
          <Link href="/" className={secondaryButton}>
            トップへ
          </Link>
        )}
        {!isFirstQuestion && (
          <button type="button" onClick={onBack} disabled={isLoading} className={secondaryButton}>
            戻る
          </button>
        )}

        <button
          type="button"
          onClick={onNext}
          disabled={!isAnswered || isLoading}
          className={`flex-1 ${primaryButton}`}
        >
          {nextButtonLabel}
        </button>
      </div>
    </>
  );
}
