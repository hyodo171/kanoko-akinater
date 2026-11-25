// =============================================
// AI の役割①：これまでの回答から、次に出すのに一番いい質問を選ぶ
// =============================================

import { z } from "zod";
import type { AnsweredQuestion, Question } from "@/lib/questions";
import type { Spot } from "@/lib/spots";
import { askAI, describeHistory, describeSpots } from "./common";

// AI への指示（役割の説明）
const SYSTEM_PROMPT = `あなたは神奈川県の観光地を当てるアキネイターの質問係です。
利用者のこれまでの回答と、今のところ合っていそうな観光地を見て、候補の質問の中から「次に聞くと観光地を最もよく絞り込める質問」を1つ選んでください。
- 上位の観光地どうしの違いが出る質問を優先する
- 回答や補足からもう好みがはっきりしている特徴を確かめる質問は避ける
- 必ず候補の id の中から1つ選ぶ`;

// 次の質問の id を返す。AI が使えなかったときは null を返す。
// topSpots: 今の回答で合っていそうな観光地（ルールで計算した上位）
export async function selectNextQuestionByAI(
  history: AnsweredQuestion[],
  candidates: Question[],
  topSpots: Spot[],
): Promise<string | null> {
  // AI に返してほしい答えの形。
  // questionId は候補の id のどれか（z.enum）に限るので、候補にない id は答えられない。
  const candidateIds = candidates.map((q) => q.id);
  const ResponseSchema = z.object({
    questionId: z.enum(candidateIds),
  });

  // 候補の質問を文章にする
  const candidateLines: string[] = [];
  for (const question of candidates) {
    candidateLines.push(`- id: ${question.id} / ${question.text}`);
  }

  const userMessage = `## 今のところ合っていそうな観光地
${describeSpots(topSpots)}

## これまでの質問と回答
${describeHistory(history)}

## 次の質問の候補
${candidateLines.join("\n")}`;

  // AI に聞く（失敗したら null が返ってくる）
  const answer = await askAI(SYSTEM_PROMPT, userMessage, ResponseSchema);
  if (answer === null) {
    return null;
  }

  return answer.questionId;
}
