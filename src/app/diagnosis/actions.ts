// =============================================
// 診断ページから呼び出す「サーバーで動く関数」（Server Function）
//
// 先頭の "use server" で、このファイルの関数はサーバーで動くようになる。
// ブラウザの診断ページから普通の関数のように呼び出せるが、
// 中身はサーバーで動くので、APIキーがブラウザに漏れない。
// =============================================

"use server";

import { headers } from "next/headers";
import { selectNextQuestionByAI } from "@/lib/ai/selectQuestion";
import { HistorySchema } from "@/lib/historySchema";
import { findNextRequiredQuestion, getDeepQuestionCandidates } from "@/lib/questions";
import type { AnsweredQuestion } from "@/lib/questions";
import { calcAnswerPreferences, recommendByRule } from "@/lib/recommend";
import { isAuthorized } from "@/lib/siteAuth";

// AI に見せる「今のところ合っていそうな観光地」の数
const TOP_SPOT_COUNT = 20;

// 次の質問の id を返す。質問がもう終わりなら null を返す。
export async function getNextQuestionId(history: AnsweredQuestion[]): Promise<string | null> {
  // 合言葉を確かめる。
  // proxy.ts でも確かめているが、Server Function は proxy の対象から外れることがあるので、
  // AI を動かす前に、ここでも必ず確かめる（Next.js のガイドで勧められているやり方）。
  // headers() は、届いたアクセスの付け札（ヘッダー）を読む関数。Next.js 16 では await が必要。
  const requestHeaders = await headers();
  const authorization = requestHeaders.get("authorization");
  if (!isAuthorized(authorization)) {
    throw new Error("合言葉が確認できません");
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
