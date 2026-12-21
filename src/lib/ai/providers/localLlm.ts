// =============================================
// ローカル LLM（Ollama・llama.cpp の llama-server など）に質問する
//
// Ollama も llama-server も「OpenAI 互換」という形式で話せるので、
// LM Studio・Groq なども、接続先（URL）を変えるだけで同じコードで使える。
// いまの標準は「Ollama ＋ qwen3.5:9b」（README.md に準備の手順がある）。
//
// .env.local に書く設定:
//   LLM_BASE_URL=http://127.0.0.1:11434/v1  ← 接続先（必須。書かなければローカル LLM は使わない）
//                                              Ollama は 11434番、llama-server は 8080番（-port で決めた番号）
//   LLM_MODEL=qwen3.5:9b                     ← モデル名。Ollama は `ollama list` の名前と同じにする
//                                              （llama-server は何でもよい）
//   LLM_REASONING_EFFORT=none                ← 「考える過程」を止める指定（下の説明を参照）
//   LLM_API_KEY=...                          ← キー（ローカルなら不要。Groq などで使う）
//   LLM_TIMEOUT_MS=60000                     ← 待つ最大の時間（ミリ秒）
//
// 「考える過程」について:
//   Qwen3.5 は、答える前に長く考える（思考モード）。考えた分も答えの長さ（MAX_TOKENS）に数えられるので、
//   止めないと、考えている途中で上限に届いて、AI が使えない扱いになってしまう。
//   - Ollama      … LLM_REASONING_EFFORT=none を書くと、送る内容に reasoning_effort: "none" を付けて止める
//   - llama-server … 起動するときに --reasoning off を付けて止める（LLM_REASONING_EFFORT は書かなくてよい）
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
  const reasoningEffort = process.env.LLM_REASONING_EFFORT ?? "";

  // 送る内容（OpenAI 互換の形式）
  // Record<string, unknown> は「名前は文字、値は何でもよいオブジェクト」という型（あとで項目を足すため）
  const body: Record<string, unknown> = {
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

  // 「考える過程」の指定（書いてあるときだけ送る。対応していない接続先にはエラーになることがあるため）
  if (reasoningEffort !== "") {
    body.reasoning_effort = reasoningEffort;
  }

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

  // 考える過程（Ollama は reasoning、llama-server は reasoning_content という名前で返す）。
  // 思考モードが止まっていると、ここに長い文が入っている。
  const reasoning = choice?.message?.reasoning ?? choice?.message?.reasoning_content;
  const hasReasoning = typeof reasoning === "string" && reasoning !== "";
  const reasoningHint = "思考モードが止まっていません。.env.local に LLM_REASONING_EFFORT=none を書いてください";

  // 長さの上限で途中で止まった答えは、JSON が壊れているので使わない
  if (choice?.finish_reason === "length") {
    if (hasReasoning) {
      throw new Error(`考えている途中で長さの上限に届きました。${reasoningHint}`);
    }
    throw new Error("答えが長すぎて途中で止まりました");
  }

  const text = choice?.message?.content;
  if (typeof text !== "string" || text === "") {
    if (hasReasoning) {
      throw new Error(`考える過程だけが返ってきて、答えが空でした。${reasoningHint}`);
    }
    throw new Error("答えが空でした");
  }
  return text;
}
