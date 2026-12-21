// =============================================
// 診断ページ（URL: /diagnosis）
// 質問に1問ずつ答えてもらい、最後に結果ページへ移動する。
// 最初に基本の質問（required）を順番に出し、その後は AI がこれまでの回答を見て次の質問を選ぶ。
// =============================================

// ボタンを押すと画面が変わる（state を使う）ので、ブラウザで動かす指定をする
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DetailStep from "@/components/DetailStep";
import PageContainer from "@/components/PageContainer";
import QuestionStep from "@/components/QuestionStep";
import {
  findNextRequiredQuestion,
  findQuestion,
  getDeepQuestionCandidates,
  questions,
  requiredQuestions,
  TOTAL_QUESTION_COUNT,
} from "@/lib/questions";
import type { AnsweredQuestion } from "@/lib/questions";
import { createResultUrl } from "@/lib/resultUrl";
import { getNextQuestionId } from "./actions";

export default function DiagnosisPage() {
  // ページ移動に使う道具
  const router = useRouter();

  // ---------- 画面が覚えておく値（state） ----------

  // 答え終わった質問の記録（答えた順）
  const [history, setHistory] = useState<AnsweredQuestion[]>([]);

  // 今表示している質問の id（1問目は、最初の基本の質問。基本の質問がなければデータの先頭の質問）
  const firstQuestion = requiredQuestions[0] ?? questions[0];
  const [currentQuestionId, setCurrentQuestionId] = useState(firstQuestion.id);

  // 今の質問で選んでいる選択肢の value（未選択なら undefined）
  const [selectedAnswer, setSelectedAnswer] = useState<string | undefined>(undefined);

  // 今の質問の補足欄の文字
  const [note, setNote] = useState("");

  // AI が次の質問を選んでいる途中かどうか
  const [isLoading, setIsLoading] = useState(false);

  // 自由入力の画面を表示しているかどうか
  const [isDetailStep, setIsDetailStep] = useState(false);

  // 自由入力の文字
  const [detailText, setDetailText] = useState("");

  // 「行ったことある場所を外す」にチェックが入っているか
  const [excludeVisited, setExcludeVisited] = useState(false);

  // ---------- ボタンなどを操作したときの処理 ----------

  // 「次へ」を押したとき
  // async を付けると、中で await（AI の返事を待つ）が使えるようになる
  async function handleNext() {
    if (selectedAnswer === undefined) {
      return;
    }

    // 今の質問の回答を記録に追加する
    const newHistory = [...history, { questionId: currentQuestionId, answer: selectedAnswer, note }];
    setHistory(newHistory);

    // AI に次の質問を選んでもらう（サーバーで動く関数を呼ぶ）
    setIsLoading(true);
    let nextId: string | null = null;
    try {
      nextId = await getNextQuestionId(newHistory);
    } catch (error) {
      // 通信できなかったときは、AI を使わずに次の質問を決める
      // （基本の質問が残っていればそれ、なければ候補の先頭。どちらもなければ null で終わり）
      console.error(error);
      const nextRequired = findNextRequiredQuestion(newHistory);
      const firstCandidate = getDeepQuestionCandidates(newHistory)[0];
      nextId = nextRequired?.id ?? firstCandidate?.id ?? null;
    }
    setIsLoading(false);

    // 次の質問のために入力欄を空にする
    setSelectedAnswer(undefined);
    setNote("");

    // 質問が終わりなら自由入力の画面へ、そうでなければ次の質問へ
    if (nextId === null) {
      setIsDetailStep(true);
    } else {
      setCurrentQuestionId(nextId);
    }
  }

  // 「戻る」を押したとき：最後に答えた質問を、答えた内容ごと元に戻す
  function handleBack() {
    const last = history[history.length - 1];
    if (last === undefined) {
      return;
    }

    setHistory(history.slice(0, -1)); // 記録から最後の1件を取り除く
    setCurrentQuestionId(last.questionId);
    setSelectedAnswer(last.answer);
    setNote(last.note);
    setIsDetailStep(false);
  }

  // 「診断結果を見る」を押したとき
  function handleSubmit() {
    const url = createResultUrl(history, detailText, excludeVisited);
    router.push(url); // 結果ページへ移動する
  }

  // ---------- 表示 ----------

  // 自由入力の画面
  if (isDetailStep) {
    return (
      <PageContainer>
        <DetailStep
          detailText={detailText}
          onChange={setDetailText}
          excludeVisited={excludeVisited}
          onExcludeVisitedChange={setExcludeVisited}
          onBack={handleBack}
          onSubmit={handleSubmit}
        />
      </PageContainer>
    );
  }

  // 質問の画面
  const currentQuestion = findQuestion(currentQuestionId) ?? firstQuestion;

  return (
    <PageContainer wide>
      <QuestionStep
        question={currentQuestion}
        questionNumber={history.length + 1}
        totalCount={TOTAL_QUESTION_COUNT}
        selectedAnswer={selectedAnswer}
        note={note}
        isLoading={isLoading}
        onSelect={setSelectedAnswer}
        onNoteChange={setNote}
        onNext={handleNext}
        onBack={handleBack}
      />
    </PageContainer>
  );
}
