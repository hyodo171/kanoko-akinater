// =============================================
// 保存した回答（質問の id と選択肢の value）を、画面に出す文に戻す
// 例: { questionId: "r_companion", answer: "option0" } → { question: "誰と行く予定？", answer: "ひとり" }
// =============================================

import { findChoice, findQuestion } from "./questions";
import type { AnsweredQuestion } from "./questions";

export type AnswerLine = {
  question: string; // 質問文
  answer: string; // 選んだ選択肢の文
  note: string; // 補足（なければ ""）
};

export function toAnswerLines(answers: AnsweredQuestion[]): AnswerLine[] {
  const lines: AnswerLine[] = [];
  for (const item of answers) {
    // 質問のデータが変わって見つからなくなったものは飛ばす
    const question = findQuestion(item.questionId);
    if (question === undefined) {
      continue;
    }
    const choice = findChoice(question, item.answer);
    if (choice === undefined) {
      continue;
    }
    lines.push({ question: question.text, answer: choice.label, note: item.note });
  }
  return lines;
}
