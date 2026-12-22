@AGENTS.md

# 観光地アキネイター（kanoko-akinater）引き継ぎメモ

このファイルは、別の PC で開発を続ける Claude 向けのメモです。2026年11〜12月に大学のノート PC で行った開発の内容をまとめています。

## 利用者について
- 大学3年生のゼミ（「納富研 旅行組」）のプロジェクト。TypeScript・React・Next.js を勉強中で、**TypeScript はこのプロジェクトで初めて触った**。
- **読みやすいコードにすること**。具体的には次のとおり。
  - `reduce` や三項演算子の入れ子より、`for` 文と `if` 文を使う
  - ファイルは役割ごとに小さく分ける
  - **日本語のコメントを丁寧に付ける**
- 変更したら、初めて出てくる考え方（型・ジェネリクス・async/await・サーバー/クライアントなど）を、初心者向けに日本語で説明する。
- 話し方の設定は、利用者のグローバルな `~/.claude/CLAUDE.md` にある（USB で移してもらう予定）。
- 利用者の Gemini の無料枠や PC の資源を、テストで無駄に使わない。

## 何を作っているか
神奈川県の観光地2000か所から、質問に答えてもらって利用者に合う場所を選び、地図で表示する Web サイト。

1. `/`：トップ
2. `/diagnosis`：質問に答える。まず基本の質問を3問、その後に深掘りの質問を7問（合計10問）。各質問に補足のテキスト欄があり、最後に自由入力もある。
3. `/result?history=[...]&detail=...`：結果を表示する。回答は URL に JSON で入れて渡しているので、再読み込みしても結果が消えない。1位の説明文と豆知識、上位5件のランキング、Leaflet の地図を表示する。

## 技術と版
- Next.js 16.4.6（App Router、Turbopack）、React 19.3、TypeScript、Tailwind CSS 4
- `zod` 4：データの検査と、AI に返してもらう JSON の形の指定に使う
- `leaflet`：地図。OpenStreetMap の地図画像を使う。ブラウザでしか動かないので、`next/dynamic` の `ssr: false` で読み込んでいる
- `@google/genai`：Gemini の予備用
- 開発時の Node.js は 24
- **Next.js 16 は以前の版と書き方が違う**。コードを書く前に、`node_modules/next/dist/docs/` の該当するガイドを読むこと（AGENTS.md を参照）。
  - 例：ページの `searchParams` は Promise になっていて、`PageProps<"/result">` の形で受け取る
- 他の人に動かしてもらうときは、**新しく create-next-app で作ったプロジェクトに中身をコピーしない**こと。部品の版や設定がずれてエラーになる。`git clone` → `npm ci` → `npm run dev` の順で動かしてもらう。

## フォルダの構成と役割
```
src/data/            ← 他のメンバーが作ったデータ。原則として編集しない
  questions.json       質問27個（tier: "required" が3個、"deep" が24個）
  spots.json           代表的な観光地100か所（12種類のタグ、予算1〜3、豆知識 facts、短い紹介 summary）
  descriptions.json    { 観光地のid: 長い説明文 }（spots.json の100か所の分）
  moreSpots.json       あとから増やした900か所（spots.json の項目＋説明文 description＋有名さ popularity 1〜3）。id は Wikidata の番号
  osmSpots.json        さらに増やした1000か所（形は moreSpots.json と同じ）。もとは OpenStreetMap で、このファイルだけ ODbL。id は osm-＋種類の頭文字（n/w/r）＋OpenStreetMap の番号
  seasons.json         （これだけは私たちが追加）{ 観光地のid: [{ months, label, closed? }] } 見ごろ・休みの月
src/data_origin/     ← 以前の全国版の古いデータ。どこからも使っていない（消してもいい）
src/lib/             ← データを読み込んで計算するプログラム
  tags.ts              12種類のタグ。TagKeySchema（z.enum）から型の TagKey を作る
  questions.ts         questions.json を zod で検査し、共通の形 Question / Choice に変換する
                       findNextRequiredQuestion / getDeepQuestionCandidates で次の質問を決める
  spots.ts             spots.json・descriptions.json・moreSpots.json・osmSpots.json を検査して1つにまとめる。ジャンル名・地域名の対応表もここ
  recommend.ts         ルールによる点数計算と、おすすめの理由の文章を作る（buildReason）
  diagnose.ts          結果ページの全体の流れ（runDiagnosis）
  historySchema.ts     回答の記録を検査する zod の検査表
  resultUrl.ts         回答を URL に入れる / URL から取り出して検査する
  hashtags.ts          （メンバー作）最後の自由入力の「#単語」を取り出し、観光地の文から探す。見つかると HASHTAG_BONUS（3）を加点
  diagnosisRecord.ts   診断の結果 ⇔ 履歴に保存する形（観光地は id だけ）の変換
  seasons.ts           seasons.json を読み、その月の見ごろ（+2点）・休み（-4点）を返す
  titles.ts            スタンプラリーの称号（数の称号7つ＋エリアの称号8つ）。名前や必要な数はここだけで変えられる
  answerLines.ts       保存した回答を「質問文 → 選んだ選択肢」の文に戻す
  ai/common.ts         askAI（AI に質問する共通の入り口）と、AI に渡す説明文を作る関数
  ai/providers/localLlm.ts   OpenAI 互換の API に fetch で送る（llama-server・Groq・Ollama などに使える）
  ai/providers/gemini.ts     Gemini（3つのモデルを順に試し、前回答えたモデルを覚えておく）
  ai/selectQuestion.ts       AI の役割①：次の質問を選ぶ
  ai/extractWeights.ts       AI の役割③：文章から好みの重みを読み取る
  ai/recommendSpots.ts       AI の役割②：候補を合う順に並べ替える
  db/database.ts       SQLite（Node 24 の node:sqlite）を開き、テーブルを作る。データは data/app.db（Git に入れない）
  db/users.ts・visits.ts・posts.ts・diagnoses.ts・stamps.ts   各テーブルの読み書き（SQL は必ず「?」のプレースホルダーで書く）
  auth/password.ts     パスワードを scrypt でハッシュにする・照らし合わせる
  auth/jwt.ts          JWT（jose・HS256・7日）を作る・確かめる。proxy.ts からも使う
  auth/session.ts      JWT を httpOnly の cookie に入れる・消す
  auth/currentUser.ts  getCurrentUser / requireUser（データを扱う前に必ずこれでログインを確かめる）
  uploads.ts           投稿の画像を data/uploads に保存・読む・消す（中身の先頭バイトで JPEG/PNG/WebP を判定）
src/proxy.ts         ← ページを開く前に cookie の JWT を確かめ、未ログインなら /login?next=... へ移す（DB は読まない）
src/app/diagnosis/actions.ts ← "use server" の Server Function。次の質問の id を返す（ログイン必須）
src/app/login・signup/        ← ログイン・新規登録（誰でも登録できる）。ログアウトは login/actions.ts
src/app/page.tsx              ← ホーム。ログイン中はメニュー（診断・提案の履歴・みんなの投稿・投稿する）と最近の提案3件
src/app/result/               ← 診断して履歴に保存し、/history/番号 へ移動する。actions.ts は「行ったことある」の印
src/app/history/              ← 提案の履歴の一覧・1件の表示（[id]、自分の履歴だけ）・削除
src/app/stamps/               ← スタンプ帳（スタンプ・称号を選ぶ・行ったことある場所の一覧）
src/app/posts/                ← みんなの投稿（?tag= でタグ検索）・投稿（posts/new）・投稿しました（posts/done/番号）・削除（自分の投稿だけ）
src/app/uploads/[fileName]/route.ts ← 投稿の画像をログインした人だけに配る
src/components/      ← 画面の部品。state は親（ページ）が持ち、部品は props で受け取って表示するだけ
  Character.tsx        （メンバー作）キャラクターの立ち絵。画像は src/assets/character.png
  HashtagMatchList.tsx （メンバー作）観光地で見つかったハッシュタグと、その文
  HistoryCard.tsx      提案の履歴1件のカード（一覧とホームで使う）
```

## 質問の流れと点数の計算
- `required` の質問は、選択肢ごとに `effect`（足すタグの重み）が決まっている。予算の質問は `budget`（1〜3）も持つ。
- `deep` の質問は、「はい（+2）〜いいえ（-2）」の5段階を、その質問の `tag` の重みとして足す。
- 同じタグの `deep` の質問は言い方違いで2つずつあるが、**すでに聞いたタグの質問は候補から外す**。
- 並び替えのときだけ、有名さ（popularity 1〜3）× `POPULARITY_BONUS`（0.5）を足す。約2000か所あると点数が同じくらいの場所が多いため。一致度（%）には入れない。
- 観光地の点数は、タグごとに `重み × (観光地のタグの強さ − 1.5)` を合計したもの。予算を超える観光地は、超えた段階の数 × `BUDGET_PENALTY`（2）を引く。
- おすすめの理由は、プログラムが作る。好みの重みがプラスで、観光地のタグの強さが2以上のものを上位3つ挙げる。

## AI の作り
- `askAI(systemPrompt, userMessage, zodSchema)` は、zod の検査表を JSON Schema に変換して AI に渡し、返ってきた JSON を検査して返す。失敗したら `null` を返す。
- **試す順番は「ローカル LLM → Gemini → null（ルールの計算に切り替える）」**。どちらを試すかは、`.env.local` に設定があるかどうかで決まる。
- `.env.local` の設定項目（このファイルは Git に入れない）
  ```
  LLM_BASE_URL=http://127.0.0.1:8080/v1   # ローカル LLM の接続先（ないとローカル LLM は使わない）
  LLM_MODEL=qwen3.5-0.8b                   # llama-server ではモデル名は何でもいい
  LLM_API_KEY=                             # Groq などを使うときだけ
  LLM_TIMEOUT_MS=60000
  GEMINI_API_KEY=                          # 予備。無料枠
  ```
- **小さいモデルでも扱えるようにしてある設計**（0.8B で実際に試した結果に基づく）
  - `max_tokens: 400` を必ず付ける。付けないと、同じ言葉をくり返して止まらなくなった（3,500トークン以上）。
  - 答えは JSON Schema で縛る。質問の id や観光地の id は `z.enum(候補)`、重みは `z.number().int().min(-2).max(2)` にする。
  - AI に渡す観光地は、ルールで計算した**上位20件だけ**にする。100件全部だと、日本語で約1万3千文字になって遅い。
  - 0.8B は**自由な文章が書けなかった**（要約を頼むと意味のない記号を並べた）。だから要約や理由の文章は AI に書かせず、プログラムで作っている。
  - 0.8B で見えた弱点：「あまり歩きたくない」をアクティブ +1 と読むなど否定を読み違える、関係ないタグにも点を付ける、並べ替えが気まぐれで表示のマッチ度と順位が合わないことがある。
- 大きいモデル（4B〜9B）に替えて質が上がったら、理由の文章を AI に書かせる形に戻すことも考えてよい。

## ローカル LLM の環境
### いまの標準：Ollama ＋ qwen3.5:9b（2026年12月に決定）
- サーバーにするメンバーの PC は RTX 3070（VRAM 8GB）。9B の 4bit（約6GB）が全部 GPU に載る上限。
- 準備の手順は README.md の「AI の準備」に詳しく書いた（利用者・メンバー向け）。
- `.env.local`: `LLM_BASE_URL=http://127.0.0.1:11434/v1`・`LLM_MODEL=qwen3.5:9b`（Ollama は名前が `ollama list` と一致しないと 404）・`LLM_REASONING_EFFORT=none`。
- **思考モードの止め方**: Ollama の OpenAI 互換の入り口（/v1）は `--reasoning off` が使えないので、`localLlm.ts` が
  `LLM_REASONING_EFFORT` を書いたときだけ `reasoning_effort` を送る。Ollama 0.40.22 で、`reasoning_effort: "none"` と
  `response_format: json_schema` を一緒に送ってもエラーにならないことを gemma3:4b で確認した（qwen3.5:9b ではまだ試していない）。
  考える過程だけが返ってきたときは、エラーの文に「LLM_REASONING_EFFORT=none を書いて」と出るようにした。
- Ollama 側は `OLLAMA_CONTEXT_LENGTH=8192`（短いとプロンプトの後ろが黙って切り捨てられる）・`OLLAMA_KEEP_ALIVE=30m` を設定する。
- 思考モードがどうしても止まらないときは、llama-server（下）に戻せばプログラムを直さずに動く。

### 大学のノート PC（参考：ここで動作を確認した）
- Core i5-1335U、メモリ16GB、Intel Iris Xe（内蔵 GPU）
- llama.cpp b12669 の Vulkan 版。CPU 版より文章の読み込みが約3.6倍速かった（pp 約492 t/s、tg 約24 t/s）。
- モデルは `unsloth/Qwen3.5-0.8B-GGUF` の Q8_0。1回の返事に5〜13秒かかった。
- 起動コマンド：`llama-server.exe -m <model> --host 127.0.0.1 --port 8080 -c 8192 -np 1 --reasoning off`
  - `--reasoning off` は「考える過程」の出力を切る設定。JSON だけを返してもらうために必要。

### 家の PC（これから準備する）
- RTX 3060（VRAM 12GB）、メモリ16GB、Windows。WSL は使わず、Windows のまま進める方針。
- llama.cpp は **CUDA 版**を使う。Windows 用の `win-cuda` の zip と `cudart` の zip の**両方**が必要。NVIDIA のドライバーも新しくしておく。
- `-ngl 99` などを付けて、モデルを全部 GPU に載せる。
- モデルは 4B〜9B くらいがおすすめ（Q4/Q5）。14B の Q4 はギリギリ。選ぶときは、その時点の Hugging Face で確認して、`llama-bench` で速さを測る。
- 起動用のバッチファイルは**英語（ASCII）だけで書く**こと。日本語を書くと cmd.exe が Shift-JIS で読んで文字化けし、起動できなかった。
- ダウンロードしたファイルは、配布元が公開している SHA-256 と照らし合わせて確認する。

## Windows でつまずいたこと
- PowerShell で npm を実行すると「スクリプトの実行が無効」と出る → `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` で直る。
- `next` が認識されない → `package.json` があるフォルダで `npm install`（または `npm ci`）をしていない。
- bash から日本語を含む JSON を curl で送ると文字化けする。日本語を送るテストは Node.js の fetch で書く。

## 動作確認のやり方
- `npx tsc --noEmit`、`npx eslint`、`npx next build` がすべて通ることを確認する。
- Gemini の無料枠を使わずにテストしたいときは、`GEMINI_API_KEY=` を空にしてサーバーを起動する。
  - 例：`GEMINI_API_KEY="" npx next start -p 3123`
- `src/lib` の関数だけを試したいときは、`jiti`（node_modules に入っている）で TS を直接読み込める。`@` の別名の設定（alias）を `src` に向けて使う。

## ログイン・投稿まわり（2026年12月に追加）
- 以前の Basic 認証（合言葉）はやめて、ユーザー名とパスワードのログインにした。トップ・ログイン・新規登録以外はログイン必須。
- `.env.local` に `SESSION_SECRET`（32文字以上）が必須。見本は `.env.example`。値を変えると全員ログアウトになる。
- データは `data/`（`app.db` と `uploads/`）。バックアップはアプリを止めてフォルダごとコピーする。
- Cloudflare Tunnel 経由でも動くように、proxy.ts のページ移動は Host / X-Forwarded-Host / X-Forwarded-Proto から住所を組み立てている。
  `NextResponse.redirect(new URL(..., request.nextUrl))` だと localhost に飛ばされ、`Location` に相対パスだけを入れると Next.js 16 の proxy は 500（Invalid URL）になった。
- 画像付きの投稿のため、`next.config.ts` の `serverActions.bodySizeLimit` を 6MB にしている（画像は5MBまで）。
- `@types/node` は、node:sqlite の型が必要なので 24 系にしている。
- 提案の履歴は `diagnoses` テーブル。回答と結果は JSON の文字にして保存し、観光地は id だけ持つ（見るときに spots.json から引き直す）。
  結果ページで保存したら `/history/番号` へ redirect するので、再読み込みしても AI は動かず、同じ結果が重ねて保存されない。
- メンバーのブランチ `feature/chara-tag`（キャラ表示・ハッシュタグ検索）は、ログイン版にマージして統合した。

## 投稿の場所の候補・投稿しました画面（2026年12月に追加）
- 投稿フォームの場所は、名前を打つと近い観光地が候補に出る（`PlaceField`）。候補を押せばその観光地の口コミ、
  押さなければ新しい場所。観光地の一覧から選ばせるのは大変すぎる、という要望から。
- 候補探し（`src/lib/placeMatch.ts`）はブラウザの中だけで、1文字ごとにすぐ動く。サーバー・AI は使わない。
  spots.json は import せず、ページから id・名前・市区町村だけの一覧を渡している（説明文をブラウザに送らないため）。
  - 名前をそろえる: NFKC・空白と記号を消す・ノ→の・ヶケガ→が。「（ ）」の中や前も別名として扱う
  - 近さの点数: 完全一致100 → 前方一致80 → 部分一致60 → 2文字ずつの組の重なり（0.4以上）。上位6件
- 候補を押さずに投稿しても、名前がアプリの観光地とそのまま同じなら、サーバーがその観光地の口コミにする（`findExactPlace`）。
- いったん「AI で仕分ける」方式も作ったが、小さいモデルが別の場所を無理に選ぶうえ、GPU のない PC では1回40〜130秒かかった。
  利用者の要望で、すぐ動く候補方式に変えた（AI は投稿では使っていない）。
- 投稿のあとは `/posts/done/番号`（自分の投稿だけ。他人の番号は 404）。どこの投稿として載せたかを表示する。

## 季節・投稿の活用・スタンプラリー（2026年12月に追加）
- **季節**: 診断した月（日本時間、自動）で `seasons.json` を見て、見ごろなら +2、休み（closed）なら -4。月は履歴にも保存する。
  `seasons.json` は一般的に知られた見ごろだけを書いた下書き。**データ担当のメンバーに確認してもらう**（特に休みの時期）。
- **位置情報は使わない**と決めた（2026年12月）。
- **行ったことある場所を外す**: 最後の画面のチェックで `/result?...&exclude=visited`。外して5か所未満になるときは外さずに計算する。
  結果ページの RetryPanel からも、同じ回答のまま外して提案し直せる（同じ URL を開くだけ。新しい履歴として保存される）。
- **結果ページに投稿**: 1位の欄に最新3件、カードに件数。`/posts?spot=id` でその観光地の口コミだけを表示。
- **ハッシュタグ検索を投稿にも**: 観光地の文で見つからなければ、その観光地への口コミの本文から探す（同じく +3）。
  アプリにない場所の投稿で見つかったものは、結果ページに別の一覧で出す（順位には入れない）。
- **スタンプラリー**: 一度でも提案された観光地（`suggested_spots`。履歴を消しても残る）に「行ったことある」を付けるとスタンプ。
  スタンプは「提案より前に付けた印」も数える。称号は `user_profiles.title_id` に保存し、表示するときに条件を満たしているか確かめ直す。
- 開発中（npm run dev）にテーブルを足しても、`getDatabase` がテーブルの作りの変化に気づいて用意し直すので、再起動はいらない。

## まだやっていないこと・検討中のこと
- qwen3.5:9b を Ollama で動かして、思考モードが止まるか・提案の質と速さを、メンバーの PC で確かめる。
- 誰でも登録できるので、荒らし対策（ログインや新規登録の回数制限、管理者による投稿の削除）は未実装。
- 季節の加点（`SEASON_BONUS` = 2）の調整。回答が少ないと、12月は温泉ばかりが上位になることがあった。
- `BUDGET_PENALTY` の調整。「なるべくお金をかけずに」を選んでも、費用¥¥¥の八景島が3位に入ったことがある。
- AI が並べ替えた順番と、表示しているマッチ度（ルールの計算による）が食い違う問題。
- 外からは Cloudflare Tunnel でつないでいる。アプリは `npm run build` → `npm start` で動かし、llama-server は `127.0.0.1` のまま外に出さない。
  PC がスリープしない設定や、起動したときに自動で立ち上がる設定（タスク スケジューラ）は未確認。
- `public/` が Git で追跡されていない（中身は create-next-app が作った SVG だけ）。
