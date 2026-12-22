// =============================================
// 提案の履歴（diagnoses テーブル）の読み書き
//
// どの関数も「だれの履歴か（userId）」を受け取り、SQL の WHERE で必ず絞り込む。
// こうしておけば、id を書き換えて他の人の履歴を見ようとしても、見つからない扱いになる。
// =============================================

import "server-only";
import { z } from "zod";
import { StoredResultSchema } from "@/lib/diagnosisRecord";
import type { StoredResult } from "@/lib/diagnosisRecord";
import { HistorySchema } from "@/lib/historySchema";
import type { AnsweredQuestion } from "@/lib/questions";
import { getDatabase, runInTransaction } from "./database";

// 一覧に出す履歴の最大の数（新しい順）
const MAX_LIST_COUNT = 100;

// 保存した履歴1件分（詳しい画面で使う）
export type SavedDiagnosis = {
  id: number;
  createdAt: string; // 提案した日時（UTC。例: "2026-12-21 05:30:00"）
  answers: AnsweredQuestion[]; // 質問への回答
  detailText: string; // 最後の自由入力
  result: StoredResult; // 診断の結果（観光地は id で入っている）
};

// データベースから読んだ1行の検査表
const DiagnosisRowSchema = z.object({
  id: z.number(),
  answers_json: z.string(),
  detail_text: z.string(),
  result_json: z.string(),
  created_at: z.string(),
});

// 1行を、画面で使う形に変える。JSON が壊れていたら null を返す
function toSavedDiagnosis(row: unknown): SavedDiagnosis | null {
  const checked = DiagnosisRowSchema.parse(row);

  // JSON.parse は、読めない文字のときエラーを投げるので try で受け止める
  let answersData: unknown;
  let resultData: unknown;
  try {
    answersData = JSON.parse(checked.answers_json);
    resultData = JSON.parse(checked.result_json);
  } catch {
    return null;
  }

  const answers = HistorySchema.safeParse(answersData);
  const result = StoredResultSchema.safeParse(resultData);
  if (!answers.success || !result.success) {
    return null;
  }

  return {
    id: checked.id,
    createdAt: checked.created_at,
    answers: answers.data,
    detailText: checked.detail_text,
    result: result.data,
  };
}

// 診断の結果を保存して、新しい id を返す。
// 提案された観光地も、スタンプラリー用に一緒に覚える（トランザクションでまとめて保存する）。
export function saveDiagnosis(
  userId: number,
  answers: AnsweredQuestion[],
  detailText: string,
  result: StoredResult,
): number {
  return runInTransaction(() => {
    const database = getDatabase();
    const insertResult = database
      .prepare("INSERT INTO diagnoses (user_id, answers_json, detail_text, result_json) VALUES (?, ?, ?, ?)")
      .run(userId, JSON.stringify(answers), detailText, JSON.stringify(result));

    // すでに提案されたことのある観光地は、最初に提案された日のまま（OR IGNORE）
    const insertSuggested = database.prepare("INSERT OR IGNORE INTO suggested_spots (user_id, spot_id) VALUES (?, ?)");
    for (const item of result.results) {
      insertSuggested.run(userId, item.spotId);
    }

    return Number(insertResult.lastInsertRowid);
  });
}

// その人の履歴を、新しい順に返す（limit 件まで）
export function listDiagnoses(userId: number, limit: number = MAX_LIST_COUNT): SavedDiagnosis[] {
  const rows = getDatabase()
    .prepare(
      `SELECT id, answers_json, detail_text, result_json, created_at
       FROM diagnoses WHERE user_id = ? ORDER BY id DESC LIMIT ?`,
    )
    .all(userId, Math.min(limit, MAX_LIST_COUNT));

  const diagnoses: SavedDiagnosis[] = [];
  for (const row of rows) {
    const saved = toSavedDiagnosis(row);
    if (saved !== null) {
      diagnoses.push(saved);
    }
  }
  return diagnoses;
}

// その人の履歴を1件返す（ない・他の人のもの・壊れているときは undefined）
export function findDiagnosis(userId: number, diagnosisId: number): SavedDiagnosis | undefined {
  const row = getDatabase()
    .prepare(
      `SELECT id, answers_json, detail_text, result_json, created_at
       FROM diagnoses WHERE id = ? AND user_id = ?`,
    )
    .get(diagnosisId, userId);
  if (row === undefined) {
    return undefined;
  }

  const saved = toSavedDiagnosis(row);
  if (saved === null) {
    return undefined;
  }
  return saved;
}

// その人の履歴の件数を返す
export function countDiagnoses(userId: number): number {
  const row = getDatabase().prepare("SELECT COUNT(*) AS count FROM diagnoses WHERE user_id = ?").get(userId);
  return z.object({ count: z.number() }).parse(row).count;
}

// その人の履歴を1件消す
export function deleteDiagnosis(userId: number, diagnosisId: number): void {
  getDatabase().prepare("DELETE FROM diagnoses WHERE id = ? AND user_id = ?").run(diagnosisId, userId);
}
