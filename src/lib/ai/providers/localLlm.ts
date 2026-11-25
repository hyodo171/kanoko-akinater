// =============================================
// ローカル LLM（llama.cpp の llama-server など）に質問する
//
// llama-server は「OpenAI 互換」という形式で話せるので、
// Ollama・LM Studio・Groq なども、接続先（URL）を変えるだけで同じコードで使える。
//
// .env.local に書く設定:
//   LLM_BASE_URL=http://127.0.0.1:8080/v1   ← 接続先（必須。書かなければローカル LLM は使わない）
//   LLM_MODEL=qwen3.5-0.8b                   ← モデル名（llama-server は何でもよい）
//   LLM_API_KEY=...                          ← キー（ローカルなら不要。Groq などで使う）
//   LLM_TIMEOUT_MS=60000                     ← 待つ最大の時間（ミリ秒）
// =============================================

// 答えの長さの上限（トークン数）。
// 小さいモデルは同じ言葉をくり返して止まらなくなることがあるので、必ず上限を付ける。
const MAX_TOKENS = 400;

// 設定がされているか（LLM_BASE_URL が書いてあるか）
export function isLocalLlmConfigured(): boolean {
  const baseUrl = process.env.LLM_BASE_URL;
  return baseUrl !== undefined && baseUrl !== "";
}

// ローカル LLM に質問して、答えの文字（JSON）を返す。うまくいかなければエラーを投げる。
export async function askLocalLlm(
  systemPrompt: string,
  userMessage: string,
  jsonSchema: Record<string, unknown>,
): Promise<string> {
  const baseUrl = process.env.LLM_BASE_URL ?? "";
  const model = process.env.LLM_MODEL ?? "local";
  const apiKey = process.env.LLM_API_KEY ?? "";
  const timeoutMs = Number(process.env.LLM_TIMEOUT_MS ?? "60000");

  // 送る内容（OpenAI 互換の形式）
  const body = {
    model: model,
    max_tokens: MAX_TOKENS,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    // この形の JSON 以外を出せないように縛る
    response_format: {
      type: "json_schema",
      json_schema: { name: "answer", schema: jsonSchema },
    },
  };

  // 送るときの付け札（ヘッダー）。キーがあるときだけ付ける
  const headers: { [name: string]: string } = { "Content-Type": "application/json" };
  if (apiKey !== "") {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  // fetch は、ブラウザや Node.js に最初から入っている「インターネットで通信する関数」
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs), // これ以上待たない
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }

  const data = await response.json();
  const choice = data.choices?.[0];

  // 長さの上限で途中で止まった答えは、JSON が壊れているので使わない
  if (choice?.finish_reason === "length") {
    throw new Error("答えが長すぎて途中で止まりました");
  }

  const text = choice?.message?.content;
  if (typeof text !== "string" || text === "") {
    throw new Error("答えが空でした");
  }
  return text;
}
