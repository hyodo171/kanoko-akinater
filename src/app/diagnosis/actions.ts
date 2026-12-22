// =============================================
// 診断ページから呼び出す「サーバーで動く関数」（Server Function）
//
// 先頭の "use server" で、このファイルの関数はサーバーで動くようになる。
// ブラウザの診断ページから普通の関数のように呼び出せるが、
// 中身はサーバーで動くので、APIキーがブラウザに漏れない。
// =============================================

"use server";

import { selectNextQuestionByAI } from "@/lib/ai/selectQuestion";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { HistorySchema } from "@/lib/historySchema";
import { findNextRequiredQuestion, getDeepQuestionCandidates } from "@/lib/questions";
import type { AnsweredQuestion } from "@/lib/questions";
import { calcAnswerPreferences, recommendByRule } from "@/lib/recommend";

// AI に見せる「今のところ合っていそうな観光地」の数
const TOP_SPOT_COUNT = 20;

// 次の質問の id を返す。質問がもう終わりなら null を返す。
export async function getNextQuestionId(history: AnsweredQuestion[]): Promise<string | null> {
  // ログインしているかを確かめる。
  // proxy.ts でも確かめているが、Server Function は画面を通さずに直接呼ばれることもあるので、
  // AI を動かす前に、ここでも必ず確かめる（Next.js のガイドで勧められているやり方）。
  const user = await getCurrentUser();
  if (user === null) {
    throw new Error("ログインが必要です");
  }

  // ブラウザから届いた値は信用せず、形をチェックする
  const checked = HistorySchema.safeParse(history);
  if (!checked.success) {
    return null;
  }
  const safeHistory = checked.data;

  // 1. まだ答えていない required の質問があれば、それを順番どおりに出す（AI は使わない）
  const nextRequired = findNextRequiredQuestion(safeHistory);
  if (nextRequired !== undefined) {
    return nextRequired.id;
  }

  // 2. deep の質問の候補を集める（候補がなければ質問は終わり）
  const candidates = getDeepQuestionCandidates(safeHistory);
  if (candidates.length === 0) {
    return null;
  }

  // 3. 今の回答で合っていそうな観光地を、ルールで計算しておく（AI に見せる）
  const ruleResults = recommendByRule(calcAnswerPreferences(safeHistory));
  const topSpots = ruleResults.slice(0, TOP_SPOT_COUNT).map((r) => r.spot);

  // 4. AI に選んでもらう
  const aiChoice = await selectNextQuestionByAI(safeHistory, candidates, topSpots);
  if (aiChoice !== null) {
    return aiChoice;
  }

  // AI が使えなかったときは、候補の先頭を出す
  return candidates[0].id;
}
