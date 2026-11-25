// =============================================
// 回答の記録（AnsweredQuestion の配列）が正しい形かを確かめる「検査表」
//
// ブラウザから送られてくる値や URL の値は、誰でも書き換えられる。
// そのまま信用せず、zod というライブラリで形をチェックしてから使う。
// =============================================

import { z } from "zod";
import { MAX_NOTE_LENGTH, TOTAL_QUESTION_COUNT } from "./questions";

// 回答の記録1件分の検査表
const AnsweredQuestionSchema = z.object({
  questionId: z.string().max(50),
  answer: z.string().max(50), // 選択肢の value（"yes" や "option2" など）
  note: z.string().max(MAX_NOTE_LENGTH),
});

// 回答の記録の配列の検査表（最大で質問の合計数まで）
export const HistorySchema = z.array(AnsweredQuestionSchema).max(TOTAL_QUESTION_COUNT);
