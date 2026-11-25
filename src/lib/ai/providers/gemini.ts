// =============================================
// Google Gemini（無料枠）に質問する
//
// .env.local に GEMINI_API_KEY=... と書いてあるときだけ使う。
// =============================================

import { GoogleGenAI } from "@google/genai";

// 使うモデル（無料枠で使えるモデル）。
// 無料枠は混雑すると「今は混んでいます」と断られることがあるので、
// 上から順番に試して、断られたら次のモデルを使う。
const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

// 1つのモデルの返事を待つ最大の時間（ミリ秒）。12000 = 12秒
const TIMEOUT_MS = 12000;

// 前回うまく答えてくれたモデル。次はこれから試すと、混んでいるモデルで待たずに済む。
// （サーバーが動いている間だけ覚えている。再起動すると忘れる）
let lastWorkingModel: string | null = null;

// 試す順番を決める：前回うまくいったモデルを先頭にして、残りは GEMINI_MODELS の順
function getModelOrder(): string[] {
  if (lastWorkingModel === null) {
    return GEMINI_MODELS;
  }
  const others = GEMINI_MODELS.filter((model) => model !== lastWorkingModel);
  return [lastWorkingModel, ...others];
}

// 設定がされているか（GEMINI_API_KEY が書いてあるか）
export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY;
  return apiKey !== undefined && apiKey !== "";
}

// Gemini に質問して、答えの文字（JSON）を返す。どのモデルもダメならエラーを投げる。
export async function askGemini(
  systemPrompt: string,
  userMessage: string,
  jsonSchema: Record<string, unknown>,
): Promise<string> {
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  for (const model of getModelOrder()) {
    try {
      const interaction = await client.interactions.create(
        {
          model: model,
          system_instruction: systemPrompt,
          input: userMessage,
          store: false, // 送った内容を Google 側に保存しない
          response_format: {
            type: "text",
            mime_type: "application/json", // JSON で答えてもらう
            schema: jsonSchema, // この形の JSON で答えてもらう
          },
        },
        {
          timeout_ms: TIMEOUT_MS, // これ以上待たない
          retries: { strategy: "none" }, // 混んでいても同じモデルでやり直さない（次のモデルを試すため）
        },
      );

      const text = interaction.output_text;
      if (text !== undefined && text !== "") {
        lastWorkingModel = model; // 次回はこのモデルから試す
        return text;
      }
    } catch (error) {
      // 混雑・時間切れ・回数制限・通信エラー など
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[AI] Gemini の ${model} を使えませんでした（${message.slice(0, 120)}）`);
    }
  }

  throw new Error("Gemini のどのモデルも使えませんでした");
}
