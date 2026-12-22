# 観光地アキネイター

質問に答えていくと、神奈川県の観光地2000か所の中から、あなたに合う場所を地図で提案する Web アプリです。
（納富研 旅行組のゼミのプロジェクト）

## 目次

1. [できること](#できること)
2. [必要なもの](#必要なもの)
3. [はじめての準備](#はじめての準備)
4. [AI の準備（Ollama と Qwen3.5）](#ai-の準備ollama-と-qwen35)
5. [起動のしかた](#起動のしかた)
6. [学外からつなぐ（Cloudflare Tunnel）](#学外からつなぐcloudflare-tunnel)
7. [データとバックアップ](#データとバックアップ)
8. [困ったとき](#困ったとき)
9. [開発する人へ](#開発する人へ)

---

## できること

| 機能 | 場所 | 説明 |
|---|---|---|
| ログイン | `/login`・`/signup` | だれでも登録できる。ホーム以外はログインが必要 |
| 診断 | `/diagnosis` | 質問10問＋最後の自由入力。`#アジサイ` のようなハッシュタグで探せる |
| 結果 | `/history/番号` | 上位5か所を地図とランキングで表示。その月の見ごろ・みんなの投稿も出る。行ったことある場所を外して提案し直せる |
| 提案の履歴 | `/history` | これまでの提案を見返す・消す |
| スタンプ帳 | `/stamps` | 提案された場所に「行ったことある」を付けるとスタンプ。数やエリアで称号がもらえる |
| みんなの投稿 | `/posts`・`/posts/new` | 口コミや、アプリにない場所の紹介。タグや観光地で絞り込める |

AI は「次の質問を選ぶ」「自由入力から好みを読み取る」「候補を合う順に並べる」の3つに使います。
**AI がなくても、ルールの計算だけで全部の機能が動きます**（結果に「AI が使えなかったため、ルールに従って計算しました」と出ます）。

---

## 必要なもの

| もの | 版・目安 | なぜ必要か |
|---|---|---|
| Windows 10/11 | — | 手順は Windows（PowerShell）で書いています |
| [Node.js](https://nodejs.org/) | **24 以上** | アプリを動かす。データベース（`node:sqlite`）に 24 の機能を使う |
| [Git](https://git-scm.com/) | — | ソースコードを取ってくる |
| [Ollama](https://ollama.com/) | 最新版 | AI を動かす（**任意**） |
| GPU | VRAM 8GB 以上（RTX 3070 で想定） | Qwen3.5 9B を速く動かす（**任意**） |

Node.js の版は、PowerShell で次のコマンドを打つと確かめられます（`v24.x.x` と出れば OK）。

```powershell
node -v
```

---

## はじめての準備

### 1. ソースコードを取ってくる

```powershell
git clone https://github.com/hyodo171/kanoko-akinater.git
```

```powershell
cd kanoko-akinater
```

```powershell
git switch feature/ver2
```

> **注意**：新しく `create-next-app` で作ったフォルダに、ファイルだけをコピーしないでください。部品の版がずれてエラーになります。

### 2. 部品（パッケージ）を入れる

```powershell
npm ci
```

「このシステムではスクリプトの実行が無効になっている」と出たときは、次を1回だけ実行してから、もう一度 `npm ci` をします。

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

### 3. 設定ファイル `.env.local` を作る

見本の `.env.example` をコピーします。`.env.local` は Git に入らないファイルなので、秘密の値はここにだけ書きます。

```powershell
Copy-Item .env.example .env.local
```

### 4. ログイン用の秘密の鍵（SESSION_SECRET）を作る

次のコマンドで、ランダムな文字が1行出てきます。

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

出てきた文字を、`.env.local` の `SESSION_SECRET=` の後ろに貼り付けます。

```
SESSION_SECRET=ここに貼り付ける
```

> **注意**
> - この値は **`.env.example` には書かない**でください（`.env.example` は GitHub に公開されます）。
> - チャットや LINE にも貼らないでください。
> - 値を変えると、全員がログアウトした状態になります。

ここまでで、AI なしで動かす準備はできました。AI を使わないなら、[起動のしかた](#起動のしかた) へ進んでください。

---

## AI の準備（Ollama と Qwen3.5）

AI のサーバーには [Ollama](https://ollama.com/) を、モデルには **Qwen3.5 9B**（`qwen3.5:9b`）を使います。
9B の 4bit 版はファイルが約6GB で、VRAM 8GB の GPU（RTX 3070 など）にぎりぎり全部載ります。

### 1. Ollama を入れて、モデルをダウンロードする

[ollama.com](https://ollama.com/) から Windows 版を入れてから、次を実行します（数GB をダウンロードします）。

```powershell
ollama pull qwen3.5:9b
```

ダウンロードできたか確かめます。一覧に `qwen3.5:9b` が出れば OK です。

```powershell
ollama list
```

> VRAM が足りなかったり、遅すぎたりするときは、ひとまわり小さい `qwen3.5:4b` を使います（`.env.local` の `LLM_MODEL` も同じ名前にします）。

### 2. Ollama の設定を変える（大事）

次の2つを設定します。

| 設定 | 値 | 理由 |
|---|---|---|
| `OLLAMA_CONTEXT_LENGTH` | `8192` | 一度に読める文章の長さ。短いままだと、AI に渡す説明（候補の観光地20か所ぶん）の後ろが**エラーも出ずに切り捨てられて**、おかしな答えになる |
| `OLLAMA_KEEP_ALIVE` | `30m` | 使い終わってからモデルをメモリに置いておく時間。短いと、しばらくぶりの診断のたびに読み込み直しで遅くなる |

PowerShell で次の2つを実行します（`setx` は「この PC のユーザーの環境変数に保存する」コマンドです）。

```powershell
setx OLLAMA_CONTEXT_LENGTH 8192
```

```powershell
setx OLLAMA_KEEP_ALIVE 30m
```

設定を読み込ませるために、**Ollama を一度終了して、起動し直します**。
画面右下のタスクバーにある Ollama のアイコンを右クリック →「Quit Ollama」で終了し、スタートメニューから Ollama をもう一度起動します。

### 3. `.env.local` に AI の設定を書く

`.env.local` の AI の部分で、次の4行の先頭の `#` を外します。

```
LLM_BASE_URL=http://127.0.0.1:11434/v1
LLM_MODEL=qwen3.5:9b
LLM_REASONING_EFFORT=none
LLM_TIMEOUT_MS=60000
```

| 設定 | 意味 |
|---|---|
| `LLM_BASE_URL` | Ollama の住所。`127.0.0.1` は「この PC の中」、`11434` は Ollama の番号 |
| `LLM_MODEL` | 使うモデル。**`ollama list` に出る名前と1文字も違わないように**する |
| `LLM_REASONING_EFFORT` | `none` で「考える過程（思考モード）」を止める。Qwen3.5 は止めないと、考えている途中で答えの長さの上限に届いて、AI が使えない扱いになる |
| `LLM_TIMEOUT_MS` | AI の返事を待つ最大の時間（ミリ秒）。60000 = 60秒 |

`.env.local` を書き換えたら、アプリを起動し直してください（起動中に書き換えても読み込まれません）。

### 4. AI がちゃんと答えるか確かめる

アプリを使う前に、Ollama が「考える過程なしで、決まった形の JSON で」答えるかを確かめます。
次をまとめて PowerShell に貼り付けて実行します。

```powershell
$body = @{
  model = "qwen3.5:9b"
  max_tokens = 100
  reasoning_effort = "none"
  messages = @(@{ role = "user"; content = "Is Kamakura in Kanagawa? Answer with JSON." })
  response_format = @{
    type = "json_schema"
    json_schema = @{ name = "answer"; schema = @{ type = "object"; properties = @{ yes = @{ type = "boolean" } }; required = @("yes") } }
  }
} | ConvertTo-Json -Depth 10
$res = Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:11434/v1/chat/completions" -ContentType "application/json" -Body $body
"answer: " + $res.choices[0].message.content
"reasoning: " + $res.choices[0].message.reasoning
"finish: " + $res.choices[0].finish_reason
```

**うまくいっているとき**

```
answer: {"yes": true}
reasoning:
finish: stop
```

- `answer` に `{"yes": true}` のような JSON が出ている
- `reasoning` が空（考える過程が止まっている）
- `finish` が `stop`

**`reasoning` に長い英文が出て、`answer` が空のとき**：思考モードが止まっていません。Ollama を最新版にしてからもう一度試してください。
それでも止まらないときは、[困ったとき](#困ったとき) の「Ollama で思考モードが止まらない」を見てください。

モデルが GPU に全部載っているかは、次のコマンドで確かめられます。`PROCESSOR` が `100% GPU` なら OK です。
`CPU` が混ざっているときは VRAM が足りていないので、`OLLAMA_CONTEXT_LENGTH` を `4096` に下げるか、`qwen3.5:4b` に替えます。

```powershell
ollama ps
```

---

## 起動のしかた

`package.json` があるフォルダ（`kanoko-akinater`）で実行します。

### 開発するとき

ファイルを保存すると、画面が自動で変わります。

```powershell
npm run dev
```

ブラウザで http://localhost:3000 を開きます。

- 同じ Wi-Fi の別の PC から `http://192.168.x.x:3000` で開いても動きます（`next.config.ts` で許可しています）。
- Cloudflare などの別のアドレスで**開発用サーバー**を開くときは、`.env.local` に `DEV_ALLOWED_ORIGINS=そのアドレス`（`https://` とポート番号は書かない）を書き足します。書かないと、ページは出てもボタンが動きません。
- みんなに使ってもらうときは、開発用ではなく、次の「本番」で動かしてください（速く、安全です）。

### みんなに使ってもらうとき（本番）

速く動く形に組み立ててから起動します。**コードを変えたら、もう一度 `npm run build` からやり直します**。

```powershell
npm run build
```

```powershell
npm start
```

### 3000番がもう使われているとき

別の番号で起動できます（例：3001番）。

```powershell
npm run dev -- -p 3001
```

### AI を使わずに試したいとき

`.env.local` の `LLM_BASE_URL` の行の先頭に `#` を付けて、アプリを起動し直します。
（Gemini の `GEMINI_API_KEY` も空にしておくと、どの AI も使わずに、ルールの計算だけで動きます）

---

## 学外からつなぐ（Cloudflare Tunnel）

サーバーにする PC で、Cloudflare Tunnel（`cloudflared`）を使って外からつなげています。

- 外に出すのは**アプリ（3000番）だけ**にします。**Ollama（11434番）は絶対に外に出さない**でください（だれでも AI を使えてしまいます）。
- アプリは `npm run build` → `npm start`（本番）で動かします。
- https でつながるので、`SESSION_COOKIE_SECURE` は書かなくて大丈夫です。
  同じ Wi-Fi の別の PC から `http://192.168.x.x:3000` のように **http で**開くときだけ、`.env.local` に `SESSION_COOKIE_SECURE=false` を書きます。
- PC がスリープするとつながらなくなります。サーバーにする PC は、Windows の設定でスリープしないようにしておきます。

---

## データとバックアップ

- データは、プロジェクトの中の **`data` フォルダ**に保存されます（Git には入りません）。
  - `data/app.db` … ユーザー・提案の履歴・行ったことある場所・投稿・スタンプなど
  - `data/uploads/` … 投稿の画像
- 表（テーブル）は、アプリが最初に起動したときに自動で作られます。新しい機能で表が増えたときも、自動で足されます。
- **バックアップ**は、アプリを止めてから `data` フォルダをまるごとコピーします。
- **`data` フォルダを消すと、全員のアカウントと投稿が消えます**。消すときは、動いているアプリを止めて、本当に消してよいか確かめてから。

---

## 困ったとき

### 「SESSION_SECRET が設定されていないか、短すぎます」と出る

- `.env.local` に `SESSION_SECRET=` の値が入っていないか、32文字より短いです。[SESSION_SECRET を作る](#4-ログイン用の秘密の鍵session_secretを作る) をやり直してください。
- `.env.example` に書いても読み込まれません。書くのは **`.env.local`** です。

### ページは出るのに、ボタンを押しても何も起きない（ログインできない）

開発用サーバー（`npm run dev`）を、localhost 以外のアドレスで開いていることが原因です。
Next.js が安全のため接続を断り、ページの部品が動き出しません。

- 本番（`npm run build` → `npm start`）で動かせば起きません。**みんなで使うときは本番にしてください**。
- 開発用のまま使うなら、`.env.local` に `DEV_ALLOWED_ORIGINS=開いているアドレス` を書いて、起動し直します（`192.168.x.x` などの同じ Wi-Fi のアドレスは、最初から許可しています）。

### 結果に「AI が使えなかったため、ルールに従って計算しました」と出る

アプリを動かしている PowerShell の画面に、`[AI] ローカル LLM を使えませんでした（…）` という行が出ています。（ ）の中が原因です。

| （ ）の中 | 原因と直し方 |
|---|---|
| `fetch failed` / `ECONNREFUSED` | Ollama が動いていない。スタートメニューから Ollama を起動する |
| `HTTP 404` … `model` … `not found` | `LLM_MODEL` の名前が違う。`ollama list` の名前と同じにする |
| `思考モードが止まっていません` | `.env.local` に `LLM_REASONING_EFFORT=none` がない。書いてアプリを起動し直す |
| `The operation was aborted due to timeout` | 返事が60秒より遅い。初回はモデルの読み込みで遅いことがある。続くときは `ollama ps` で GPU に載っているかを確かめる |

`.env.local` を書き換えたら、アプリの起動し直しを忘れずに。

### Ollama で思考モードが止まらない

Ollama の版によっては、`reasoning_effort` が効かないという報告があります。

1. まず Ollama を最新版にして、[AI がちゃんと答えるか確かめる](#4-ai-がちゃんと答えるか確かめる) をもう一度試します。
2. それでもだめなら、AI のサーバーを **llama-server**（llama.cpp）に替えます。プログラムは直さなくて大丈夫です。
   - 起動するときに `--reasoning off` を付けると、確実に止まります。
   - `.env.local` は `LLM_BASE_URL=http://127.0.0.1:8080/v1` にして、`LLM_REASONING_EFFORT` の行は消します。
   - 詳しくは `CLAUDE_project_kankoAkinator.md` の「ローカル LLM の環境」を見てください。

### `next` が認識されません、と出る

`npm ci` をしていないか、`package.json` がないフォルダで実行しています。`kanoko-akinater` フォルダに移ってから `npm ci` をします。

### 画面は出るが、表を足したはずの機能でエラーになる

`npm start`（本番）で動かしているときは、コードを取り込んだあとに `npm run build` をやり直してから `npm start` します。

---

## 開発する人へ

- 細かい作り・決めたこと・まだやっていないことは [`CLAUDE_project_kankoAkinator.md`](./CLAUDE_project_kankoAkinator.md) にまとめています。
- このプロジェクトの Next.js は 16 です。以前の版と書き方が違うところがあるので、[`AGENTS.md`](./AGENTS.md) を読んでください。
- 変更したら、次の3つが全部通ることを確かめます。

```powershell
npx tsc --noEmit
```

```powershell
npx eslint
```

```powershell
npx next build
```

- 観光地・質問のデータは `src/data/` にあります。
  - `spots.json`・`descriptions.json`・`questions.json` … 代表的な観光地100か所と質問（データ担当）
  - `moreSpots.json` … あとから増やした900か所。1行が1か所で、説明文も一緒に入っています
  - `osmSpots.json` … さらに増やした1000か所（グルメ・自然・温泉・レジャーなどが中心）。形は `moreSpots.json` と同じです
  - `seasons.json` … 季節の見ごろ・休みの時期
- 観光地を増やすときは、`moreSpots.json` に1行足します（`id` はほかと重ならないようにする。`popularity` は有名さで、1: 知る人ぞ知る 〜 3: 代表的）。
- `moreSpots.json` の場所・位置・豆知識は、[Wikidata](https://www.wikidata.org/)（CC0）、[ウィキペディア日本語版](https://ja.wikipedia.org/)、国土地理院の逆ジオコーディング（位置から市区町村を調べる機能）をもとにしています。文章は書き直したもので、12種類の特徴の強さ・費用・有名さは目安です。
- `osmSpots.json` の場所と位置は、[OpenStreetMap](https://www.openstreetmap.org/copyright)（© OpenStreetMap contributors）の2026年12月22日のデータをもとにしています。このファイルは、OpenStreetMap と同じ [ODbL](https://opendatacommons.org/licenses/odbl/1-0/) というライセンスで公開しています。使う人は「© OpenStreetMap contributors」と書き、作り変えたデータを公開するときは同じライセンスにする決まりです。紹介文と豆知識、特徴の強さ・費用・有名さは、このアプリのために AI で書いたもので、内容を1か所ずつは確かめていません。まちがいを見つけたら直してください。
- 営業しているか・公開しているかは1か所ずつ確かめていません。実際に行く前に、公式サイトなどで確かめてください。
