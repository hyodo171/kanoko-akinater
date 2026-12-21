// =============================================
// 診断ページ → 結果ページ への回答の受け渡し
//
// 回答は URL に入れて渡す。例:
//   /result?history=[{"questionId":"r_companion","answer":"option0","note":""},...]&detail=温泉&exclude=visited
// exclude=visited は「行ったことある場所を外す」を選んだときだけ付ける。
// URL に入っているので、ページを再読み込みしても結果が消えない。
// =============================================

import { findChoice, findQuestion, MAX_DETAIL_LENGTH } from "./questions";
import type { AnsweredQuestion } from "./questions";
import { HistorySchema } from "./historySchema";

// 回答から、結果ページの URL を作る（診断ページで使う）
export function createResultUrl(history: AnsweredQuestion[], detailText: string, excludeVisited: boolean): string {
  const params = new URLSearchParams();

  // 配列を JSON という文字の形に変換して入れる
  params.set("history", JSON.stringify(history));

  if (detailText.trim() !== "") {
    params.set("detail", detailText);
  }

  if (excludeVisited) {
    params.set("exclude", "visited");
  }

  return `/result?${params.toString()}`;
}

// URL の "history" を、回答の記録に戻す（結果ページで使う）
// 形がおかしいときは null を返す。
export function parseHistory(text: string | string[] | undefined): AnsweredQuestion[] | null {
  // 文字列でなければ（未指定・複数指定）失敗
  if (typeof text !== "string") {
    return null;
  }

  // JSON として読めなければ失敗（JSON.parse は読めないとエラーを投げるので try で受け止める）
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }

  // 検査表どおりの形かチェックする
  const checked = HistorySchema.safeParse(data);
  if (!checked.success || checked.data.length === 0) {
    return null;
  }

  // データにない質問や選択肢が入っていたら失敗
  for (const item of checked.data) {
    const question = findQuestion(item.questionId);
    if (question === undefined) {
      return null;
    }
    if (findChoice(question, item.answer) === undefined) {
      return null;
    }
  }

  return checked.data;
}

// URL の "detail" を、自由入力の文字に戻す（結果ページで使う）
export function parseDetail(text: string | string[] | undefined): string {
  if (typeof text !== "string") {
    return "";
  }
  return text.slice(0, MAX_DETAIL_LENGTH);
}

// URL の "exclude" から、「行ったことある場所を外す」を選んだかを読む（結果ページで使う）
export function parseExcludeVisited(text: string | string[] | undefined): boolean {
  return text === "visited";
}
